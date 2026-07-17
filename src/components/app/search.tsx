"use client";

import { MagnifyingGlassIcon } from "@heroicons/react/24/outline";
import { useNavigate } from "@tanstack/react-router";
import { useDebouncedCallback } from "use-debounce";
import { Input } from "@/components/ui/input";

export default function Search({
  placeholder,
  defaultValue,
}: {
  placeholder: string;
  defaultValue: string;
}) {
  const navigate = useNavigate({ from: "/search/" });

  const handleSearch = useDebouncedCallback((term: string) => {
    void navigate({ search: { query: term }, replace: true });
  }, 200);

  return (
    <div className="relative flex w-full max-w-md self-center">
      <MagnifyingGlassIcon className="pointer-events-none absolute left-3 top-1/2 z-10 h-[18px] w-[18px] -translate-y-1/2 text-muted-foreground" />
      <label htmlFor="search" className="sr-only">
        Search
      </label>
      <Input
        id="search"
        className="pl-10"
        placeholder={placeholder}
        defaultValue={defaultValue}
        onChange={(e) => {
          handleSearch(e.target.value);
        }}
        autoFocus
      />
    </div>
  );
}
