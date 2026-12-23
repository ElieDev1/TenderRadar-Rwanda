import { type ComponentProps, useId } from "react";
import type { Option } from "@/lib/types";

type Props = Omit<ComponentProps<"select">, "id"> & {
  label: string;
  options: Option[];
  anyLabel?: string;
};

export function Select({ label, options, anyLabel = "Any", ...props }: Props) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="block text-sm font-semibold">
        {label}
      </label>
      <select
        {...props}
        id={id}
        className="mt-1 min-h-11 w-full rounded-control border border-line-strong bg-surface px-3 py-2"
      >
        <option value="">{anyLabel}</option>
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </div>
  );
}
