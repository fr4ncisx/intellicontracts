"use client";

import React, {
  useState,
  useRef,
  useEffect,
  useId,
  type ChangeEvent,
  type KeyboardEvent,
} from "react";
import { ChevronDown, Check, Search, Loader2 } from "lucide-react";

export interface ComboboxOption {
  readonly value: string;
  readonly label: string;
  readonly icon?: React.ReactNode;
  readonly secondaryText?: string;
}

export interface SearchableComboboxProps {
  readonly id?: string;
  readonly name?: string;
  readonly value: string;
  readonly options: readonly ComboboxOption[];
  readonly onChange: (value: string, option?: ComboboxOption) => void;
  readonly placeholder?: string;
  readonly searchPlaceholder?: string;
  readonly noResultsText?: string;
  readonly disabled?: boolean;
  readonly loading?: boolean;
  readonly error?: boolean;
  readonly allowCustom?: boolean;
  readonly className?: string;
  readonly required?: boolean;
}

export function SearchableCombobox({
  id,
  name,
  value,
  options,
  onChange,
  placeholder = "Select an option...",
  searchPlaceholder = "Search...",
  noResultsText = "No results found",
  disabled = false,
  loading = false,
  error = false,
  allowCustom = false,
  className = "",
  required = false,
}: SearchableComboboxProps) {
  const generatedId = useId();
  const inputId = id || generatedId;
  const listboxId = `${inputId}-listbox`;

  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [highlightedIndex, setHighlightedIndex] = useState(-1);

  const containerRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);

  const selectedOption = options.find((opt) => opt.value === value);

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const filteredOptions = options.filter(
    (opt) =>
      opt.label.toLowerCase().includes(normalizedQuery) ||
      (opt.secondaryText &&
        opt.secondaryText.toLowerCase().includes(normalizedQuery)),
  );

  const showCustomOption =
    allowCustom &&
    normalizedQuery.length > 0 &&
    !options.some(
      (opt) =>
        opt.label.toLowerCase() === normalizedQuery ||
        opt.value.toLowerCase() === normalizedQuery,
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

  const handleSelectOption = (opt: ComboboxOption) => {
    onChange(opt.value, opt);
    setIsOpen(false);
  };

  const handleSelectCustom = () => {
    const customVal = searchQuery.trim();
    if (customVal) {
      onChange(customVal, { value: customVal, label: customVal });
      setIsOpen(false);
    }
  };

  const totalSelectableCount =
    filteredOptions.length + (showCustomOption ? 1 : 0);

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setHighlightedIndex((prev) =>
        prev < totalSelectableCount - 1 ? prev + 1 : 0,
      );
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setHighlightedIndex((prev) =>
        prev > 0 ? prev - 1 : totalSelectableCount - 1,
      );
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (showCustomOption && highlightedIndex === filteredOptions.length) {
        handleSelectCustom();
      } else if (filteredOptions[highlightedIndex]) {
        handleSelectOption(filteredOptions[highlightedIndex]);
      } else if (allowCustom && searchQuery.trim()) {
        handleSelectCustom();
      }
    } else if (e.key === "Escape") {
      e.preventDefault();
      setIsOpen(false);
    } else if (e.key === "Tab") {
      setIsOpen(false);
    }
  };

  const handleSearchChange = (e: ChangeEvent<HTMLInputElement>) => {
    setSearchQuery(e.target.value);
    setHighlightedIndex(0);
  };

  return (
    <div ref={containerRef} className={`relative w-full ${className}`}>
      {name && (
        <input type="hidden" name={name} value={value} required={required} />
      )}

      <button
        type="button"
        id={inputId}
        disabled={disabled || loading}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-controls={listboxId}
        aria-required={required}
        onClick={() => setIsOpen((prev) => !prev)}
        className={`w-full flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl bg-surface border text-sm text-left transition cursor-pointer disabled:cursor-not-allowed disabled:opacity-50 disabled:bg-canvas ${
          error
            ? "border-rose-500 focus:border-rose-500 focus:ring-1 focus:ring-rose-500/20"
            : isOpen
              ? "border-border-focus ring-1 ring-cyan-500/20"
              : "border-border hover:border-border focus:border-border-focus focus:ring-1 focus:ring-trust/30"
        }`}
      >
        <span className="flex items-center gap-2 truncate">
          {loading ? (
            <Loader2 className="w-4 h-4 text-ink-muted animate-spin flex-shrink-0" />
          ) : selectedOption?.icon ? (
            <span className="flex-shrink-0">{selectedOption.icon}</span>
          ) : null}

          <span
            className={`truncate ${
              selectedOption || value ? "text-white" : "text-ink-faint"
            }`}
          >
            {selectedOption?.label || value || placeholder}
          </span>
        </span>

        <ChevronDown
          className={`w-4 h-4 text-ink-muted flex-shrink-0 transition-transform duration-200 ${
            isOpen ? "rotate-180 text-ink" : ""
          }`}
        />
      </button>

      {isOpen && (
        <div className="absolute left-0 right-0 z-50 mt-1.5 rounded-2xl bg-canvas border border-border shadow-sm overflow-hidden animate-fade-in-up">
          <div className="p-2 border-b border-border">
            <div className="relative flex items-center">
              <Search className="absolute left-2.5 w-3.5 h-3.5 text-ink-faint" />
              <input
                ref={searchInputRef}
                type="text"
                value={searchQuery}
                onChange={handleSearchChange}
                onKeyDown={handleKeyDown}
                placeholder={searchPlaceholder}
                className="w-full pl-8 pr-3 py-1.5 text-xs rounded-lg bg-surface border border-border text-white placeholder-ink-faint focus:outline-none focus:border-border-focus transition"
              />
            </div>
          </div>

          <ul
            id={listboxId}
            ref={listRef}
            role="listbox"
            tabIndex={-1}
            className="max-h-56 overflow-y-auto p-1.5 space-y-0.5"
          >
            {filteredOptions.length === 0 && !showCustomOption ? (
              <li className="px-3 py-3 text-center text-xs text-ink-faint">
                {noResultsText}
              </li>
            ) : (
              filteredOptions.map((opt, idx) => {
                const isSelected = opt.value === value;
                const isHighlighted = idx === highlightedIndex;

                return (
                  <li
                    key={opt.value}
                    role="option"
                    aria-selected={isSelected}
                    onClick={() => handleSelectOption(opt)}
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
                      {opt.icon && (
                        <span className="flex-shrink-0">{opt.icon}</span>
                      )}
                      <span className="truncate">{opt.label}</span>
                      {opt.secondaryText && (
                        <span className="text-[10px] text-ink-faint flex-shrink-0">
                          {opt.secondaryText}
                        </span>
                      )}
                    </div>
                    {isSelected && (
                      <Check className="w-3.5 h-3.5 text-ink flex-shrink-0" />
                    )}
                  </li>
                );
              })
            )}

            {showCustomOption && (
              <li
                role="option"
                aria-selected={false}
                onClick={handleSelectCustom}
                onMouseEnter={() => setHighlightedIndex(filteredOptions.length)}
                className={`flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-xs cursor-pointer border-t border-border mt-1 ${
                  highlightedIndex === filteredOptions.length
                    ? "bg-surface-elevated text-ink font-medium"
                    : "text-ink-muted hover:bg-surface hover:text-ink"
                }`}
              >
                <div className="flex items-center gap-1.5 truncate">
                  <span className="text-ink-faint">Use:</span>
                  <span className="text-ink font-semibold truncate">
                    &ldquo;{searchQuery.trim()}&rdquo;
                  </span>
                </div>
              </li>
            )}
          </ul>
        </div>
      )}
    </div>
  );
}
