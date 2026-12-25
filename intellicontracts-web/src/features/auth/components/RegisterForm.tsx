"use client";

import React, { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { User, Building2, MapPin, Lock, FileBadge } from "lucide-react";
import { registerUser } from "../services/auth-api";
import { useAuthStore } from "../stores/auth-store";
import { useI18n } from "@/shared/i18n/i18n-context";
import { LoadingSpinner } from "@/shared/components/LoadingSkeleton";
import { RegisterSchema } from "@intellicontracts/schemas";
import { safeValidate } from "@/shared/utils/zod-helpers";
import { SearchableCombobox } from "@/shared/components/SearchableCombobox";
import { PhoneInputGroup } from "@/shared/components/PhoneInputGroup";
import { CountryFlag } from "@/shared/components/CountryFlag";
import { useGeoLocation } from "@/shared/hooks/use-geo-location";
import { ClientErrorAlert } from "@/shared/components/ClientErrorAlert";

type AccountType = "individual" | "company";

export function RegisterForm() {
  const router = useRouter();
  const setAuth = useAuthStore((s) => s.setAuth);
  const { t, locale } = useI18n();
  const geo = useGeoLocation();
  const [accountType, setAccountType] = useState<AccountType>("individual");
  const [isPending, startTransition] = useTransition();
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [formError, setFormError] = useState<unknown>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const handleGoogleAuth = () => {
    setIsGoogleLoading(true);
    window.location.assign("/api/v1/auth/google");
  };

  const handleSubmitAction = (formData: FormData) => {
    setFormError(null);
    setFieldErrors({});

    const email = (formData.get("email") as string)?.trim() ?? "";
    const password = (formData.get("password") as string) ?? "";
    const confirmPassword = (formData.get("confirmPassword") as string) ?? "";
    const country =
      (formData.get("country") as string)?.trim() || geo.selectedCountry;
    const state =
      (formData.get("state") as string)?.trim() || geo.selectedState;
    const city = (formData.get("city") as string)?.trim() || geo.selectedCity;
    const phone =
      (formData.get("phone") as string)?.trim() ||
      `${geo.phoneDialCode} ${geo.phoneNumber}`.trim();

    const rawFullName = (formData.get("fullName") as string)?.trim() ?? "";
    const rawBirthDate = (formData.get("birthDate") as string)?.trim() ?? "";
    const companyName = (formData.get("companyName") as string)?.trim() ?? "";
    const taxId = (formData.get("taxId") as string)?.trim() ?? "";
    const legalRep =
      (formData.get("legalRepresentative") as string)?.trim() ?? "";

    if (password !== confirmPassword) {
      setFieldErrors({
        confirmPassword: t.clientErrors.passwordsMismatchMsg,
      });
      setFormError(t.clientErrors.passwordsMismatchMsg);
      return;
    }

    const fullName = accountType === "individual" ? rawFullName : companyName;
    const birthDate = accountType === "individual" ? rawBirthDate : undefined;

    const payload = {
      fullName,
      email,
      password,
      accountType,
      country,
      state,
      city,
      phone,
      birthDate: birthDate || undefined,
      companyName: accountType === "company" ? companyName : undefined,
      taxId: taxId || undefined,
      legalRepresentative: accountType === "company" ? legalRep : undefined,
    };

    const validation = safeValidate(RegisterSchema, payload);

    if (!validation.success) {
      setFieldErrors(validation.errors);
      setFormError(
        validation.errors.fullName ||
          validation.errors.email ||
          validation.errors.password ||
          validation.errors.birthDate ||
          validation.errors.country ||
          validation.errors.state ||
          validation.errors.city ||
          validation.errors.phone ||
          validation.errors.companyName ||
          validation.errors.taxId ||
          validation.errors.legalRepresentative ||
          t.clientErrors.validationErrorMsg,
      );
      return;
    }

    startTransition(async () => {
      try {
        const response = await registerUser({
          email: validation.data.email,
          password: validation.data.password,
          fullName: validation.data.fullName,
          accountType: validation.data.accountType,
          country: validation.data.country,
          state: validation.data.state,
          city: validation.data.city,
          phone: validation.data.phone,
          birthDate: validation.data.birthDate,
          companyName: validation.data.companyName,
          taxId: validation.data.taxId,
          legalRepresentative: validation.data.legalRepresentative,
        });
        setAuth(response.accessToken, response.user);
        router.push("/contracts");
      } catch (err) {
        setFormError(err);
      }
    });
  };

  return (
    <div className="w-full max-w-2xl mx-auto p-5 sm:p-6 rounded-2xl bg-surface border border-border shadow-soft text-ink animate-fade-in-up">
      <div className="text-center mb-4">
        <h1 className="text-xl sm:text-2xl font-semibold text-ink tracking-tight">
          {t.auth.signUpTitle}
        </h1>
        <p className="text-xs text-ink-muted mt-1">{t.auth.signUpDesc}</p>
      </div>

      <div className="mb-4 space-y-3">
        <button
          type="button"
          disabled={isPending || isGoogleLoading}
          onClick={handleGoogleAuth}
          className="w-full flex items-center justify-center gap-3 px-4 py-2.5 rounded-xl border border-border bg-surface-elevated hover:bg-surface-hover text-ink text-sm font-medium whitespace-nowrap transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <svg className="w-5 h-5" viewBox="0 0 24 24" aria-hidden="true">
            <path
              d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
              fill="#4285F4"
            />
            <path
              d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
              fill="#34A853"
            />
            <path
              d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
              fill="#FBBC05"
            />
            <path
              d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
              fill="#EA4335"
            />
          </svg>
          <span>
            {isGoogleLoading
              ? locale === "es"
                ? "Redirigiendo a Google..."
                : "Redirecting to Google..."
              : t.auth.googleSignIn}
          </span>
        </button>

        <div className="relative">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-border" />
          </div>
          <div className="relative flex justify-center text-xs">
            <span className="bg-surface px-3 text-ink-faint font-medium">
              {locale === "es"
                ? "o regístrate con tu correo"
                : "or sign up with email"}
            </span>
          </div>
        </div>
      </div>

      <div className="mb-4">
        <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-surface-elevated/60 border border-border">
          <button
            type="button"
            onClick={() => {
              setAccountType("individual");
              setFieldErrors({});
            }}
            className={`flex items-center justify-center gap-2 py-2 px-3 rounded-lg text-xs font-semibold transition cursor-pointer ${
              accountType === "individual"
                ? "bg-primary text-primary-ink shadow-sm"
                : "text-ink-muted hover:text-white"
            }`}
          >
            <User className="w-4 h-4" />
            <span>{t.auth.individualTab}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setAccountType("company");
              setFieldErrors({});
            }}
            className={`flex items-center justify-center gap-2 py-2 px-3 rounded-lg text-xs font-semibold transition cursor-pointer ${
              accountType === "company"
                ? "bg-primary text-primary-ink shadow-sm"
                : "text-ink-muted hover:text-white"
            }`}
          >
            <Building2 className="w-4 h-4" />
            <span>{t.auth.companyTab}</span>
          </button>
        </div>
      </div>

      <ClientErrorAlert
        error={formError}
        onDismiss={() => setFormError(null)}
      />

      <form action={handleSubmitAction} noValidate className="space-y-4">
        <div className="space-y-2.5">
          <div className="flex items-center gap-2 pb-1 border-b border-border text-[11px] font-semibold text-ink-muted uppercase tracking-wider">
            <FileBadge className="w-3.5 h-3.5 text-ink-muted" />
            <span>{t.auth.sectionIdentity}</span>
          </div>

          {accountType === "individual" ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div className="sm:col-span-2">
                <label
                  htmlFor="reg-fullname"
                  className="block text-xs font-semibold text-ink-muted mb-1"
                >
                  {t.auth.individualFullNameLabel}{" "}
                  <span className="text-rose-400">*</span>
                </label>
                <input
                  id="reg-fullname"
                  name="fullName"
                  type="text"
                  required
                  autoComplete="name"
                  placeholder={t.auth.individualFullNamePlaceholder}
                  className={`w-full px-3.5 py-2.5 rounded-xl bg-surface border text-white placeholder-ink-faint text-sm focus:outline-none focus:ring-1 transition ${
                    fieldErrors.fullName
                      ? "border-rose-500 focus:border-rose-500 focus:ring-rose-500/20"
                      : "border-border focus:border-border-focus focus:ring-trust/30"
                  }`}
                />
                {fieldErrors.fullName && (
                  <span className="text-rose-400 text-xs mt-1 block">
                    {fieldErrors.fullName}
                  </span>
                )}
              </div>

              <div className="sm:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label
                    htmlFor="reg-birthdate"
                    className="block text-xs font-semibold text-ink-muted mb-1"
                  >
                    {t.auth.birthDateLabel}{" "}
                    <span className="text-rose-400">*</span>
                  </label>
                  <input
                    id="reg-birthdate"
                    name="birthDate"
                    type="date"
                    required
                    max={new Date().toISOString().split("T")[0]}
                    className={`w-full px-3.5 py-2.5 rounded-xl bg-surface border text-white placeholder-ink-faint text-sm focus:outline-none focus:ring-1 transition ${
                      fieldErrors.birthDate
                        ? "border-rose-500 focus:border-rose-500 focus:ring-rose-500/20"
                        : "border-border focus:border-border-focus focus:ring-trust/30"
                    }`}
                  />
                  {fieldErrors.birthDate && (
                    <span className="text-rose-400 text-xs mt-1 block">
                      {fieldErrors.birthDate}
                    </span>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="reg-ind-taxid"
                    className="block text-xs font-semibold text-ink-muted mb-1"
                  >
                    {t.auth.individualTaxIdLabel}
                  </label>
                  <input
                    id="reg-ind-taxid"
                    name="taxId"
                    type="text"
                    placeholder={t.auth.individualTaxIdPlaceholder}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-surface border border-border text-white placeholder-ink-faint text-sm focus:outline-none focus:border-border-focus focus:ring-1 focus:ring-trust/30 transition"
                  />
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <div>
                <label
                  htmlFor="reg-companyname"
                  className="block text-xs font-semibold text-ink-muted mb-1"
                >
                  {t.auth.companyNameLabel}{" "}
                  <span className="text-rose-400">*</span>
                </label>
                <input
                  id="reg-companyname"
                  name="companyName"
                  type="text"
                  required
                  placeholder={t.auth.companyNamePlaceholder}
                  className={`w-full px-3.5 py-2.5 rounded-xl bg-surface border text-white placeholder-ink-faint text-sm focus:outline-none focus:ring-1 transition ${
                    fieldErrors.companyName
                      ? "border-rose-500 focus:border-rose-500 focus:ring-rose-500/20"
                      : "border-border focus:border-border-focus focus:ring-trust/30"
                  }`}
                />
                {fieldErrors.companyName && (
                  <span className="text-rose-400 text-xs mt-1 block">
                    {fieldErrors.companyName}
                  </span>
                )}
              </div>

              <div className="sm:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label
                    htmlFor="reg-taxid"
                    className="block text-xs font-semibold text-ink-muted mb-1"
                  >
                    {t.auth.companyTaxIdLabel}{" "}
                    <span className="text-rose-400">*</span>
                  </label>
                  <input
                    id="reg-taxid"
                    name="taxId"
                    type="text"
                    required
                    placeholder={t.auth.companyTaxIdPlaceholder}
                    className={`w-full px-3.5 py-2.5 rounded-xl bg-surface border text-white placeholder-ink-faint text-sm focus:outline-none focus:ring-1 transition ${
                      fieldErrors.taxId
                        ? "border-rose-500 focus:border-rose-500 focus:ring-rose-500/20"
                        : "border-border focus:border-border-focus focus:ring-trust/30"
                    }`}
                  />
                  {fieldErrors.taxId && (
                    <span className="text-rose-400 text-xs mt-1 block">
                      {fieldErrors.taxId}
                    </span>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="reg-repname"
                    className="block text-xs font-semibold text-ink-muted mb-1"
                  >
                    {t.auth.legalRepLabel}{" "}
                    <span className="text-rose-400">*</span>
                  </label>
                  <input
                    id="reg-repname"
                    name="legalRepresentative"
                    type="text"
                    required
                    placeholder={t.auth.legalRepPlaceholder}
                    className={`w-full px-3.5 py-2.5 rounded-xl bg-surface border text-white placeholder-ink-faint text-sm focus:outline-none focus:ring-1 transition ${
                      fieldErrors.legalRepresentative
                        ? "border-rose-500 focus:border-rose-500 focus:ring-rose-500/20"
                        : "border-border focus:border-border-focus focus:ring-trust/30"
                    }`}
                  />
                  {fieldErrors.legalRepresentative && (
                    <span className="text-rose-400 text-xs mt-1 block">
                      {fieldErrors.legalRepresentative}
                    </span>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="space-y-2.5">
          <div className="flex items-center gap-2 pb-1 border-b border-border text-[11px] font-semibold text-ink-muted uppercase tracking-wider">
            <MapPin className="w-3.5 h-3.5 text-ink-muted" />
            <span>{t.auth.sectionLocation}</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div>
              <label
                htmlFor="reg-country"
                className="block text-xs font-semibold text-ink-muted mb-1"
              >
                {t.auth.countryLabel} <span className="text-rose-400">*</span>
              </label>
              <SearchableCombobox
                id="reg-country"
                name="country"
                value={geo.selectedCountry}
                options={geo.countries.map((c) => ({
                  value: c.name,
                  label: c.name,
                  icon: <CountryFlag isoCode={c.isoCode} />,
                }))}
                onChange={(val) => {
                  geo.selectCountry(val);
                  if (fieldErrors.country) {
                    setFieldErrors((prev) => ({ ...prev, country: "" }));
                  }
                }}
                placeholder={t.auth.selectCountry || t.auth.countryPlaceholder}
                searchPlaceholder={t.auth.searchPlaceholder}
                noResultsText={t.auth.noResultsFound}
                loading={geo.isLoadingCountries}
                error={Boolean(fieldErrors.country)}
                required
              />
              {fieldErrors.country && (
                <span className="text-rose-400 text-xs mt-1 block">
                  {fieldErrors.country}
                </span>
              )}
            </div>

            <div>
              <label
                htmlFor="reg-state"
                className="block text-xs font-semibold text-ink-muted mb-1"
              >
                {t.auth.stateLabel} <span className="text-rose-400">*</span>
              </label>
              <SearchableCombobox
                id="reg-state"
                name="state"
                value={geo.selectedState}
                options={geo.states.map((s) => ({
                  value: s.name,
                  label: s.name,
                }))}
                onChange={(val) => {
                  geo.selectState(val);
                  if (fieldErrors.state) {
                    setFieldErrors((prev) => ({ ...prev, state: "" }));
                  }
                }}
                placeholder={
                  !geo.selectedCountry
                    ? t.auth.selectCountry
                    : t.auth.selectState || t.auth.statePlaceholder
                }
                searchPlaceholder={t.auth.searchPlaceholder}
                noResultsText={t.auth.noResultsFound}
                disabled={!geo.selectedCountry}
                loading={geo.isLoadingStates}
                error={Boolean(fieldErrors.state)}
                allowCustom
                required
              />
              {fieldErrors.state && (
                <span className="text-rose-400 text-xs mt-1 block">
                  {fieldErrors.state}
                </span>
              )}
            </div>

            <div>
              <label
                htmlFor="reg-city"
                className="block text-xs font-semibold text-ink-muted mb-1"
              >
                {t.auth.cityLabel} <span className="text-rose-400">*</span>
              </label>
              <SearchableCombobox
                id="reg-city"
                name="city"
                value={geo.selectedCity}
                options={geo.cities.map((c) => ({
                  value: c,
                  label: c,
                }))}
                onChange={(val) => {
                  geo.selectCity(val);
                  if (fieldErrors.city) {
                    setFieldErrors((prev) => ({ ...prev, city: "" }));
                  }
                }}
                placeholder={
                  !geo.selectedState
                    ? t.auth.selectState
                    : t.auth.selectCity || t.auth.cityPlaceholder
                }
                searchPlaceholder={t.auth.searchPlaceholder}
                noResultsText={t.auth.noResultsFound}
                disabled={!geo.selectedState}
                loading={geo.isLoadingCities}
                error={Boolean(fieldErrors.city)}
                allowCustom
                required
              />
              {fieldErrors.city && (
                <span className="text-rose-400 text-xs mt-1 block">
                  {fieldErrors.city}
                </span>
              )}
            </div>

            <div>
              <label
                htmlFor="reg-phone"
                className="block text-xs font-semibold text-ink-muted mb-1"
              >
                {t.auth.phoneLabel} <span className="text-rose-400">*</span>
              </label>
              <PhoneInputGroup
                id="reg-phone"
                name="phone"
                countries={geo.countries}
                dialCode={geo.phoneDialCode}
                onDialCodeChange={geo.changeDialCode}
                phoneNumber={geo.phoneNumber}
                onPhoneNumberChange={(val) => {
                  geo.changePhoneNumber(val);
                  if (fieldErrors.phone) {
                    setFieldErrors((prev) => ({ ...prev, phone: "" }));
                  }
                }}
                placeholder={t.auth.phonePlaceholder}
                error={Boolean(fieldErrors.phone)}
                required
              />
              {fieldErrors.phone && (
                <span className="text-rose-400 text-xs mt-1 block">
                  {fieldErrors.phone}
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="space-y-2.5">
          <div className="flex items-center gap-2 pb-1 border-b border-border text-[11px] font-semibold text-ink-muted uppercase tracking-wider">
            <Lock className="w-3.5 h-3.5 text-ink-muted" />
            <span>{t.auth.sectionSecurity}</span>
          </div>

          <div>
            <label
              htmlFor="reg-email"
              className="block text-xs font-semibold text-ink-muted mb-1"
            >
              {t.auth.emailLabel} <span className="text-rose-400">*</span>
            </label>
            <input
              id="reg-email"
              name="email"
              type="email"
              required
              autoComplete="email"
              placeholder={t.auth.emailPlaceholder}
              className={`w-full px-3.5 py-2 rounded-xl bg-surface border text-ink placeholder-ink-faint text-sm focus:outline-none focus:ring-1 transition ${
                fieldErrors.email
                  ? "border-rose-500 focus:border-rose-500 focus:ring-rose-500/20"
                  : "border-border focus:border-border-focus focus:ring-trust/30"
              }`}
            />
            {fieldErrors.email && (
              <span className="text-rose-400 text-xs mt-1 block">
                {fieldErrors.email}
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div>
              <label
                htmlFor="reg-password"
                className="block text-xs font-semibold text-ink-muted mb-1"
              >
                {t.auth.passwordLabel} <span className="text-rose-400">*</span>
              </label>
              <input
                id="reg-password"
                name="password"
                type="password"
                required
                autoComplete="new-password"
                placeholder={t.auth.passwordPlaceholder}
                className={`w-full px-3.5 py-2.5 rounded-xl bg-surface border text-white placeholder-ink-faint text-sm focus:outline-none focus:ring-1 transition ${
                  fieldErrors.password
                    ? "border-rose-500 focus:border-rose-500 focus:ring-rose-500/20"
                    : "border-border focus:border-border-focus focus:ring-trust/30"
                }`}
              />
              {fieldErrors.password && (
                <span className="text-rose-400 text-xs mt-1 block">
                  {fieldErrors.password}
                </span>
              )}
            </div>

            <div>
              <label
                htmlFor="reg-confirm-password"
                className="block text-xs font-semibold text-ink-muted mb-1"
              >
                {t.auth.confirmPasswordLabel}{" "}
                <span className="text-rose-400">*</span>
              </label>
              <input
                id="reg-confirm-password"
                name="confirmPassword"
                type="password"
                required
                autoComplete="new-password"
                placeholder={t.auth.confirmPasswordPlaceholder}
                className={`w-full px-3.5 py-2.5 rounded-xl bg-surface border text-white placeholder-ink-faint text-sm focus:outline-none focus:ring-1 transition ${
                  fieldErrors.confirmPassword
                    ? "border-rose-500 focus:border-rose-500 focus:ring-rose-500/20"
                    : "border-border focus:border-border-focus focus:ring-trust/30"
                }`}
              />
              {fieldErrors.confirmPassword && (
                <span className="text-rose-400 text-xs mt-1 block">
                  {fieldErrors.confirmPassword}
                </span>
              )}
            </div>
          </div>
        </div>

        <button
          type="submit"
          disabled={isPending}
          className="w-full mt-4 py-3 px-4 rounded-xl bg-primary hover:bg-primary-hover disabled:opacity-50 text-primary-ink text-sm font-bold shadow-sm transition flex items-center justify-center gap-2 cursor-pointer disabled:cursor-not-allowed"
        >
          {isPending ? (
            <>
              <LoadingSpinner size="sm" />
              <span>{t.auth.creatingAccount}</span>
            </>
          ) : (
            t.auth.signUpBtn
          )}
        </button>
      </form>

      <div className="mt-6 pt-6 border-t border-border text-center text-xs text-ink-muted">
        {t.auth.haveAccount}{" "}
        <Link
          href="/login"
          className="font-semibold text-trust hover:text-ink transition"
        >
          {t.auth.signInLink}
        </Link>
      </div>
    </div>
  );
}
