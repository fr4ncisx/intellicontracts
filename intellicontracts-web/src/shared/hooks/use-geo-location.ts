"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import type { PhoneCountryOption } from "../components/PhoneInputGroup";

export interface GeoStateItem {
  readonly name: string;
  readonly isoCode: string;
}

const countriesCache: { data: PhoneCountryOption[] | null } = { data: null };
const statesCache = new Map<string, GeoStateItem[]>();
const citiesCache = new Map<string, string[]>();

export function useGeoLocation(initialValues?: {
  readonly country?: string;
  readonly state?: string;
  readonly city?: string;
  readonly phone?: string;
}) {
  const [countries, setCountries] = useState<PhoneCountryOption[]>(
    countriesCache.data || [],
  );
  const [states, setStates] = useState<GeoStateItem[]>([]);
  const [cities, setCities] = useState<string[]>([]);

  const [selectedCountry, setSelectedCountry] = useState(
    initialValues?.country || "",
  );
  const [selectedCountryIso, setSelectedCountryIso] = useState("");

  const [selectedState, setSelectedState] = useState(
    initialValues?.state || "",
  );
  const [selectedStateIso, setSelectedStateIso] = useState("");

  const [selectedCity, setSelectedCity] = useState(initialValues?.city || "");

  const [phoneDialCode, setPhoneDialCode] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const isPhoneManuallyEdited = useRef(false);

  const [isLoadingCountries, setIsLoadingCountries] = useState(
    !countriesCache.data,
  );
  const [isLoadingStates, setIsLoadingStates] = useState(false);
  const [isLoadingCities, setIsLoadingCities] = useState(false);

  useEffect(() => {
    if (initialValues?.phone) {
      const parts = initialValues.phone.trim().split(" ");
      if (parts[0]?.startsWith("+")) {
        setPhoneDialCode(parts[0]);
        setPhoneNumber(parts.slice(1).join(" "));
        isPhoneManuallyEdited.current = true;
      } else {
        setPhoneNumber(initialValues.phone);
      }
    }
  }, [initialValues?.phone]);

  useEffect(() => {
    let isMounted = true;

    async function loadCountries() {
      if (countriesCache.data) {
        setCountries(countriesCache.data);
        setIsLoadingCountries(false);
        return;
      }

      try {
        const res = await fetch("/api/v1/geo/countries");
        if (!res.ok) {
          throw new Error("Failed to load countries");
        }
        const data = (await res.json()) as PhoneCountryOption[];
        countriesCache.data = data;
        if (isMounted) {
          setCountries(data);
          setIsLoadingCountries(false);
        }
      } catch {
        if (isMounted) {
          setIsLoadingCountries(false);
        }
      }
    }

    loadCountries();

    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    if (!countries.length) {
      return;
    }

    if (selectedCountry) {
      const match = countries.find(
        (c) =>
          c.name.toLowerCase() === selectedCountry.toLowerCase() ||
          c.isoCode.toLowerCase() === selectedCountry.toLowerCase(),
      );

      if (match && match.isoCode !== selectedCountryIso) {
        setSelectedCountryIso(match.isoCode);
        if (!isPhoneManuallyEdited.current) {
          setPhoneDialCode(match.phonecode);
        }
      }
      return;
    }
  }, [countries, selectedCountry, selectedCountryIso, phoneDialCode]);

  useEffect(() => {
    if (!selectedCountryIso) {
      setStates([]);
      return;
    }

    let isMounted = true;

    async function loadStates() {
      const cacheKey = selectedCountryIso;
      if (statesCache.has(cacheKey)) {
        const cached = statesCache.get(cacheKey) || [];
        setStates(cached);
        return;
      }

      setIsLoadingStates(true);
      try {
        const res = await fetch(
          `/api/v1/geo/states?country=${encodeURIComponent(selectedCountryIso)}`,
        );
        if (!res.ok) {
          throw new Error("Failed to load states");
        }
        const data = (await res.json()) as GeoStateItem[];
        statesCache.set(cacheKey, data);
        if (isMounted) {
          setStates(data);
          setIsLoadingStates(false);
        }
      } catch {
        if (isMounted) {
          setIsLoadingStates(false);
        }
      }
    }

    loadStates();

    return () => {
      isMounted = false;
    };
  }, [selectedCountryIso]);

  useEffect(() => {
    if (!states.length || !selectedState) {
      return;
    }

    const match = states.find(
      (s) =>
        s.name.toLowerCase() === selectedState.toLowerCase() ||
        s.isoCode.toLowerCase() === selectedState.toLowerCase(),
    );

    if (match && match.isoCode !== selectedStateIso) {
      setSelectedStateIso(match.isoCode);
    }
  }, [states, selectedState, selectedStateIso]);

  useEffect(() => {
    if (!selectedCountryIso || !selectedStateIso) {
      setCities([]);
      return;
    }

    let isMounted = true;

    async function loadCities() {
      const cacheKey = `${selectedCountryIso}_${selectedStateIso}`;
      if (citiesCache.has(cacheKey)) {
        const cached = citiesCache.get(cacheKey) || [];
        setCities(cached);
        return;
      }

      setIsLoadingCities(true);
      try {
        const res = await fetch(
          `/api/v1/geo/cities?country=${encodeURIComponent(
            selectedCountryIso,
          )}&state=${encodeURIComponent(selectedStateIso)}`,
        );
        if (!res.ok) {
          throw new Error("Failed to load cities");
        }
        const data = (await res.json()) as string[];
        citiesCache.set(cacheKey, data);
        if (isMounted) {
          setCities(data);
          setIsLoadingCities(false);
        }
      } catch {
        if (isMounted) {
          setIsLoadingCities(false);
        }
      }
    }

    loadCities();

    return () => {
      isMounted = false;
    };
  }, [selectedCountryIso, selectedStateIso]);

  const selectCountry = useCallback(
    (name: string) => {
      setSelectedCountry(name);
      setSelectedState("");
      setSelectedStateIso("");
      setSelectedCity("");
      setCities([]);

      const match = countries.find(
        (c) =>
          c.name.toLowerCase() === name.toLowerCase() ||
          c.isoCode.toLowerCase() === name.toLowerCase(),
      );

      if (match) {
        setSelectedCountryIso(match.isoCode);
        if (!isPhoneManuallyEdited.current) {
          setPhoneDialCode(match.phonecode);
        }
      } else {
        setSelectedCountryIso("");
      }
    },
    [countries],
  );

  const selectState = useCallback(
    (name: string) => {
      setSelectedState(name);
      setSelectedCity("");
      setCities([]);

      const match = states.find(
        (s) =>
          s.name.toLowerCase() === name.toLowerCase() ||
          s.isoCode.toLowerCase() === name.toLowerCase(),
      );

      if (match) {
        setSelectedStateIso(match.isoCode);
      } else {
        setSelectedStateIso(name);
      }
    },
    [states],
  );

  const selectCity = useCallback((name: string) => {
    setSelectedCity(name);
  }, []);

  const changeDialCode = useCallback((code: string) => {
    isPhoneManuallyEdited.current = true;
    setPhoneDialCode(code);
  }, []);

  const changePhoneNumber = useCallback((num: string) => {
    setPhoneNumber(num);
  }, []);

  return {
    countries,
    states,
    cities,
    selectedCountry,
    selectedState,
    selectedCity,
    phoneDialCode,
    phoneNumber,
    isLoadingCountries,
    isLoadingStates,
    isLoadingCities,
    selectCountry,
    selectState,
    selectCity,
    changeDialCode,
    changePhoneNumber,
  };
}
