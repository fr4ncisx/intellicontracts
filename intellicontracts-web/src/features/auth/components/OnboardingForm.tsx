"use client";

import React, { useState, useTransition, useEffect } from "react";
import { useRouter } from "next/navigation";
import { UserCheck, User, Building2, MapPin, FileBadge } from "lucide-react";
import { completeUserProfile } from "../services/auth-api";
import { useAuthStore } from "../stores/auth-store";
import { useI18n } from "@/shared/i18n/i18n-context";
import { LoadingSpinner } from "@/shared/components/LoadingSkeleton";
import { CompleteProfileSchema } from "@intellicontracts/schemas";
import { safeValidate } from "@/shared/utils/zod-helpers";
import { SearchableCombobox } from "@/shared/components/SearchableCombobox";
import { PhoneInputGroup } from "@/shared/components/PhoneInputGroup";
import { CountryFlag } from "@/shared/components/CountryFlag";
import { useGeoLocation } from "@/shared/hooks/use-geo-location";
import { ClientErrorAlert } from "@/shared/components/ClientErrorAlert";

type AccountType = "individual" | "company";

export function OnboardingForm() {
  const router = useRouter();
  const { user, setAuth, isAuthenticated, isLoading } = useAuthStore();
  const { t } = useI18n();
  const geo = useGeoLocation({
    country: user?.country || undefined,
    state: user?.state || undefined,
    city: user?.city || undefined,
    phone: user?.phone || undefined,
  });

  const [accountType, setAccountType] = useState<AccountType>(
    (user?.accountType as AccountType) || "individual",
  );
  const [isPending, startTransition] = useTransition();
  const [formError, setFormError] = useState<unknown>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.push("/login");
    } else if (!isLoading && user?.isProfileComplete) {
      router.push("/contracts");
    }
  }, [isLoading, isAuthenticated, user, router]);

  const handleSubmitAction = (formData: FormData) => {
    setFormError(null);
    setFieldErrors({});

    const country =
      (formData.get("country") as string)?.trim() || geo.selectedCountry;
    const state =
      (formData.get("state") as string)?.trim() || geo.selectedState;
    const city = (formData.get("city") as string)?.trim() || geo.selectedCity;
    const phone =
      (formData.get("phone") as string)?.trim() ||
      `${geo.phoneDialCode} ${geo.phoneNumber}`.trim();

    const rawBirthDate = (formData.get("birthDate") as string)?.trim() ?? "";
    const companyName = (formData.get("companyName") as string)?.trim() ?? "";
    const taxId = (formData.get("taxId") as string)?.trim() ?? "";
    const legalRep =
      (formData.get("legalRepresentative") as string)?.trim() ?? "";

    const birthDate = accountType === "individual" ? rawBirthDate : undefined;

    const payload = {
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

    const validation = safeValidate(CompleteProfileSchema, payload);

    if (!validation.success) {
      setFieldErrors(validation.errors);
      setFormError(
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
        const updatedUser = await completeUserProfile({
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
        setAuth(updatedUser);
        router.push("/contracts");
      } catch (err) {
        setFormError(err);
      }
    });
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center p-12">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  return (
    <div className="w-full max-w-xl mx-auto p-6 sm:p-8 rounded-2xl bg-surface bg-canvas border border-border shadow-sm text-ink animate-fade-in-up">
      <div className="text-center mb-6">
        <div className="w-12 h-12 rounded-2xl bg-surface-elevated border border-border flex items-center justify-center text-ink-muted mx-auto shadow-sm mb-4">
          <UserCheck className="w-6 h-6" />
        </div>
        <h1 className="text-2xl font-semibold text-white tracking-tight">
          {t.auth.onboardingTitle}
        </h1>
        <p className="text-xs text-ink-muted mt-2">{t.auth.onboardingDesc}</p>
        {user?.email && (
          <p className="mt-2 text-xs text-ink-muted font-mono">{user.email}</p>
        )}
      </div>

      <div className="mb-6">
        <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-surface border border-border">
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

      <form action={handleSubmitAction} className="space-y-6">
        <div className="space-y-3.5">
          <div className="flex items-center gap-2 pb-1.5 border-b border-border text-xs font-bold text-ink-muted uppercase tracking-wider">
            <FileBadge className="w-3.5 h-3.5 text-ink-muted" />
            <span>{t.auth.sectionIdentity}</span>
          </div>

          {accountType === "individual" ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="onboard-birthdate"
                  className="block text-xs font-semibold text-ink-muted mb-1"
                >
                  {t.auth.birthDateLabel}{" "}
                  <span className="text-rose-400">*</span>
                </label>
                <input
                  id="onboard-birthdate"
                  name="birthDate"
                  type="date"
                  required
                  defaultValue={user?.birthDate || ""}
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
                  htmlFor="onboard-ind-taxid"
                  className="block text-xs font-semibold text-ink-muted mb-1"
                >
                  {t.auth.individualTaxIdLabel}
                </label>
                <input
                  id="onboard-ind-taxid"
                  name="taxId"
                  type="text"
                  defaultValue={user?.taxId || ""}
                  placeholder={t.auth.individualTaxIdPlaceholder}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-surface border border-border text-white placeholder-ink-faint text-sm focus:outline-none focus:border-border-focus focus:ring-1 focus:ring-trust/30 transition"
                />
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <div>
                <label
                  htmlFor="onboard-companyname"
                  className="block text-xs font-semibold text-ink-muted mb-1"
                >
                  {t.auth.companyNameLabel}{" "}
                  <span className="text-rose-400">*</span>
                </label>
                <input
                  id="onboard-companyname"
                  name="companyName"
                  type="text"
                  required
                  defaultValue={user?.companyName || ""}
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

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="onboard-taxid"
                    className="block text-xs font-semibold text-ink-muted mb-1"
                  >
                    {t.auth.companyTaxIdLabel}{" "}
                    <span className="text-rose-400">*</span>
                  </label>
                  <input
                    id="onboard-taxid"
                    name="taxId"
                    type="text"
                    required
                    defaultValue={user?.taxId || ""}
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
                    htmlFor="onboard-repname"
                    className="block text-xs font-semibold text-ink-muted mb-1"
                  >
                    {t.auth.legalRepLabel}{" "}
                    <span className="text-rose-400">*</span>
                  </label>
                  <input
                    id="onboard-repname"
                    name="legalRepresentative"
                    type="text"
                    required
                    defaultValue={user?.legalRepresentative || ""}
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

        <div className="space-y-3.5">
          <div className="flex items-center gap-2 pb-1.5 border-b border-border text-xs font-bold text-ink-muted uppercase tracking-wider">
            <MapPin className="w-3.5 h-3.5 text-ink-muted" />
            <span>{t.auth.sectionLocation}</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="onboard-country"
                className="block text-xs font-semibold text-ink-muted mb-1"
              >
                {t.auth.countryLabel} <span className="text-rose-400">*</span>
              </label>
              <SearchableCombobox
                id="onboard-country"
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
                htmlFor="onboard-state"
                className="block text-xs font-semibold text-ink-muted mb-1"
              >
                {t.auth.stateLabel} <span className="text-rose-400">*</span>
              </label>
              <SearchableCombobox
                id="onboard-state"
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
                htmlFor="onboard-city"
                className="block text-xs font-semibold text-ink-muted mb-1"
              >
                {t.auth.cityLabel} <span className="text-rose-400">*</span>
              </label>
              <SearchableCombobox
                id="onboard-city"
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
                htmlFor="onboard-phone"
                className="block text-xs font-semibold text-ink-muted mb-1"
              >
                {t.auth.phoneLabel} <span className="text-rose-400">*</span>
              </label>
              <PhoneInputGroup
                id="onboard-phone"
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

        <button
          type="submit"
          disabled={isPending}
          className="w-full mt-4 py-3 px-4 rounded-xl bg-primary hover:bg-primary-hover disabled:opacity-50 text-primary-ink text-sm font-bold shadow-sm transition flex items-center justify-center gap-2 cursor-pointer disabled:cursor-not-allowed"
        >
          {isPending ? (
            <>
              <LoadingSpinner size="sm" />
              <span>{t.auth.completingProfile}</span>
            </>
          ) : (
            t.auth.onboardingSubmitBtn
          )}
        </button>
      </form>
    </div>
  );
}
