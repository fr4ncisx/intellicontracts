"use client";

import React, {
  useState,
  useRef,
  useEffect,
  type ChangeEvent,
  type KeyboardEvent,
} from "react";
import { ChevronDown, Search, Check, Globe } from "lucide-react";
import { CountryFlag } from "./CountryFlag";

export interface PhoneCountryOption {
  readonly name: string;
  readonly isoCode: string;
  readonly flag: string;
  readonly phonecode: string;
}

export interface PhoneInputGroupProps {
  readonly id?: string;
  readonly name?: string;
  readonly countries: readonly PhoneCountryOption[];
  readonly dialCode: string;
  readonly onDialCodeChange: (dialCode: string) => void;
  readonly phoneNumber: string;
  readonly onPhoneNumberChange: (number: string) => void;
  readonly error?: boolean;
  readonly disabled?: boolean;
  readonly placeholder?: string;
  readonly required?: boolean;
}

export function PhoneInputGroup({
  id = "phone-input",
  name = "phone",
  countries,
  dialCode,
  onDialCodeChange,
  phoneNumber,
  onPhoneNumberChange,
  error = false,
  disabled = false,
  placeholder = "Phone number...",
  required = false,
}: PhoneInputGroupProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [highlightedIndex, setHighlightedIndex] = useState(0);

  const containerRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);

  const selectedCountry = dialCode
    ? countries.find((c) => c.phonecode === dialCode)
    : undefined;

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const filteredCountries = countries.filter(
    (c) =>
      c.name.toLowerCase().includes(normalizedQuery) ||
      c.phonecode.toLowerCase().includes(normalizedQuery) ||
      c.isoCode.toLowerCase().includes(normalizedQuery),
  );

  useEffect(() => {
    function handleClickOutside(event: globalThis.MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  useEffect(() => {
    if (isOpen) {
      setSearchQuery("");
      setHighlightedIndex(0);
      setTimeout(() => {
        searchInputRef.current?.focus();
      }, 20);
    }
  }, [isOpen]);

  useEffect(() => {
    if (highlightedIndex >= 0 && listRef.current) {
      const activeEl = listRef.current.children[
        highlightedIndex
      ] as HTMLElement;
      if (activeEl) {
        activeEl.scrollIntoView({ block: "nearest" });
      }
    }
  }, [highlightedIndex]);

  const handleSelectCountry = (c: PhoneCountryOption) => {
    onDialCodeChange(c.phonecode);
    setIsOpen(false);
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setHighlightedIndex((prev) =>
        prev < filteredCountries.length - 1 ? prev + 1 : 0,
      );
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setHighlightedIndex((prev) =>
        prev > 0 ? prev - 1 : filteredCountries.length - 1,
      );
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (filteredCountries[highlightedIndex]) {
        handleSelectCountry(filteredCountries[highlightedIndex]);
      }
    } else if (e.key === "Escape" || e.key === "Tab") {
      setIsOpen(false);
    }
  };

  const fullPhoneValue = dialCode
    ? `${dialCode} ${phoneNumber.trim()}`
    : phoneNumber;

  return (
    <div ref={containerRef} className="relative w-full">
      <input type="hidden" name={name} value={fullPhoneValue} />

      <div
        className={`flex items-center rounded-xl bg-surface border transition ${
          error
            ? "border-rose-500 focus-within:border-rose-500 focus-within:ring-1 focus-within:ring-rose-500/20"
            : "border-border focus-within:border-border-focus focus-within:ring-1 focus-within:ring-cyan-500/20"
        }`}
      >
        <button
          type="button"
          disabled={disabled || countries.length === 0}
          onClick={() => setIsOpen((prev) => !prev)}
          className="flex items-center gap-1.5 px-3 py-2.5 border-r border-border hover:bg-surface-elevated rounded-l-xl text-xs font-semibold text-ink transition cursor-pointer flex-shrink-0 disabled:opacity-50 disabled:cursor-not-allowed"
          aria-expanded={isOpen}
          aria-haspopup="listbox"
        >
          {selectedCountry ? (
            <>
              <CountryFlag isoCode={selectedCountry.isoCode} />
              <span className="text-ink-muted font-mono">
                {selectedCountry.phonecode}
              </span>
            </>
          ) : (
            <>
              <Globe className="w-4 h-4 text-ink-muted shrink-0" />
              <span className="text-ink-muted font-mono text-xs">
                {dialCode || (countries.length === 0 ? "..." : "+...")}
              </span>
            </>
          )}
          <ChevronDown
            className={`w-3.5 h-3.5 text-ink-muted transition-transform ${
              isOpen ? "rotate-180 text-ink" : ""
            }`}
          />
        </button>

        <input
          id={id}
          type="tel"
          value={phoneNumber}
          disabled={disabled}
          required={required}
          placeholder={placeholder}
          onChange={(e: ChangeEvent<HTMLInputElement>) =>
            onPhoneNumberChange(e.target.value)
          }
          className="w-full px-3 py-2.5 bg-transparent text-white placeholder-ink-faint text-sm focus:outline-none"
        />
      </div>

      {isOpen && (
        <div className="absolute left-0 z-50 mt-1.5 w-72 rounded-2xl bg-canvas border border-border shadow-sm overflow-hidden animate-fade-in-up">
          <div className="p-2 border-b border-border">
            <div className="relative flex items-center">
              <Search className="absolute left-2.5 w-3.5 h-3.5 text-ink-faint" />
              <input
                ref={searchInputRef}
                type="text"
                value={searchQuery}
                onChange={(e: ChangeEvent<HTMLInputElement>) => {
                  setSearchQuery(e.target.value);
                  setHighlightedIndex(0);
                }}
                onKeyDown={handleKeyDown}
                placeholder="Search country or code..."
                className="w-full pl-8 pr-3 py-1.5 text-xs rounded-lg bg-surface border border-border text-white placeholder-ink-faint focus:outline-none focus:border-border-focus transition"
              />
            </div>
          </div>

          <ul
            ref={listRef}
            role="listbox"
            tabIndex={-1}
            className="max-h-56 overflow-y-auto p-1.5 space-y-0.5"
          >
            {filteredCountries.length === 0 ? (
              <li className="px-3 py-3 text-center text-xs text-ink-faint">
                No countries found
              </li>
            ) : (
              filteredCountries.map((c, idx) => {
                const isSelected = c.phonecode === dialCode;
                const isHighlighted = idx === highlightedIndex;

                return (
                  <li
                    key={`${c.isoCode}-${c.phonecode}`}
                    role="option"
                    aria-selected={isSelected}
                    onClick={() => handleSelectCountry(c)}
                    onMouseEnter={() => setHighlightedIndex(idx)}
                    className={`flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-xs cursor-pointer transition ${
                      isSelected
                        ? "bg-surface-elevated text-ink font-medium"
                        : isHighlighted
                          ? "bg-surface-elevated text-white"
                          : "text-ink-muted hover:bg-surface hover:text-white"
                    }`}
                  >
                    <div className="flex items-center gap-2 truncate">
                      <CountryFlag isoCode={c.isoCode} />
                      <span className="truncate">{c.name}</span>
                    </div>

                    <div className="flex items-center gap-1 flex-shrink-0">
                      <span className="font-mono text-[11px] text-ink-muted">
                        {c.phonecode}
                      </span>
                      {isSelected && <Check className="w-3.5 h-3.5 text-ink" />}
                    </div>
                  </li>
                );
              })
            )}
          </ul>
        </div>
      )}
    </div>
  );
}
