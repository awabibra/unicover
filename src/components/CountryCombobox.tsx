'use client';

import { Combobox, Transition } from '@headlessui/react';
import { ChevronDown } from 'lucide-react';
import { Fragment, useEffect, useMemo, useState } from 'react';
import {
  fetchCountryOptions,
  type CountryOption,
} from '@/lib/countries';

type CountryComboboxProps = {
  label: string;
  value: string | null;
  onChange: (isoAlpha2: string) => void;
};

export function CountryCombobox({
  label,
  value,
  onChange,
}: CountryComboboxProps) {
  const [countries, setCountries] = useState<CountryOption[]>([]);
  const [query, setQuery] = useState('');
  const [loadError, setLoadError] = useState(false);

  useEffect(() => {
    let active = true;

    void fetchCountryOptions()
      .then((options) => {
        if (active) {
          setCountries(options);
          setLoadError(false);
        }
      })
      .catch(() => {
        if (active) {
          setLoadError(true);
        }
      });

    return () => {
      active = false;
    };
  }, []);

  const selectedCountry =
    countries.find((country) => country.iso_alpha2 === value) ?? null;

  const filteredCountries = useMemo(() => {
    const normalizedQuery = query.trim().toLocaleLowerCase();
    if (!normalizedQuery) {
      return countries;
    }

    return countries.filter((country) =>
      `${country.name} ${country.iso_alpha2} ${country.iso_alpha3}`
        .toLocaleLowerCase()
        .includes(normalizedQuery),
    );
  }, [countries, query]);

  return (
    <div className="flex flex-col gap-3">
      <label className="text-sm font-medium uppercase tracking-widest text-zinc-500">
        {label}
      </label>
      <Combobox
        value={selectedCountry}
        onChange={(country: CountryOption | null) => {
          if (country) {
            onChange(country.iso_alpha2);
          }
        }}
        by="iso_alpha2"
      >
        <div className="relative mt-1">
          <div className="group relative flex w-full items-center rounded-xl border border-white/10 bg-white/[0.03] text-left shadow-md transition-colors hover:bg-white/10 focus-within:border-[#7C3AED] focus-within:ring-1 focus-within:ring-[#7C3AED]">
            <Combobox.Input
              className="w-full border-none bg-transparent py-3 pl-4 pr-10 text-sm leading-5 text-white outline-none placeholder-zinc-500 focus:ring-0"
              displayValue={(country: CountryOption | null) =>
                country?.name ?? ''
              }
              onChange={(event) => setQuery(event.target.value)}
              placeholder={
                loadError
                  ? 'Country list unavailable'
                  : countries.length === 0
                    ? 'Loading countries…'
                    : 'Search country…'
              }
              disabled={loadError}
            />
            <Combobox.Button className="absolute inset-y-0 right-0 flex items-center pr-4">
              <ChevronDown
                className="h-4 w-4 text-zinc-400 transition-colors group-hover:text-white"
                aria-hidden="true"
              />
            </Combobox.Button>
          </div>
          <Transition
            as={Fragment}
            leave="transition ease-in duration-100"
            leaveFrom="opacity-100"
            leaveTo="opacity-0"
            afterLeave={() => setQuery('')}
          >
            <Combobox.Options className="absolute z-50 mt-2 max-h-60 w-full overflow-auto rounded-xl border border-white/10 bg-[#121212] py-1 text-base shadow-[0_0_40px_rgba(0,0,0,0.5)] ring-1 ring-black/5 focus:outline-none sm:text-sm">
              {filteredCountries.length === 0 ? (
                <div className="relative cursor-default select-none px-4 py-2 text-zinc-500">
                  Nothing found.
                </div>
              ) : (
                filteredCountries.map((country) => (
                  <Combobox.Option
                    key={country.iso_alpha2}
                    className={({ active }) =>
                      `relative cursor-pointer select-none px-4 py-2.5 transition-colors ${
                        active
                          ? 'bg-[#7C3AED]/20 text-white'
                          : 'text-zinc-400'
                      }`
                    }
                    value={country}
                  >
                    {({ selected }) => (
                      <span
                        className={`block truncate ${
                          selected
                            ? 'font-medium text-[#7C3AED]'
                            : 'font-normal'
                        }`}
                      >
                        {country.name}
                        <span className="ml-2 text-xs text-zinc-600">
                          {country.iso_alpha2}
                        </span>
                      </span>
                    )}
                  </Combobox.Option>
                ))
              )}
            </Combobox.Options>
          </Transition>
        </div>
      </Combobox>
      {loadError ? (
        <p className="text-xs text-red-400">
          Countries could not be loaded. Please retry before continuing.
        </p>
      ) : null}
    </div>
  );
}
