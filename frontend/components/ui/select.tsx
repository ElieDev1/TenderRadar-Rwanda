import { type ComponentProps, useId } from "react";
import type { Option } from "@/lib/types";

type Props = Omit<ComponentProps<"select">, "id"> & {
  label: string;
  options: Option[];
  /** Text of the empty choice, or null when a choice is required. */
  anyLabel?: string | null;
  errors?: string[];
};

export function Select({ label, options, anyLabel = "Any", errors, ...props }: Props) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="block text-sm font-semibold">
        {label}
      </label>
      <select
        {...props}
        id={id}
        aria-invalid={errors?.length ? true : undefined}
        aria-describedby={errors?.length ? `${id}-error` : undefined}
        className="mt-1 min-h-11 w-full rounded-control border border-line-strong bg-surface px-3 py-2"
      >
        {anyLabel !== null && <option value="">{anyLabel}</option>}
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      {errors?.length ? (
        <p id={`${id}-error`} className="mt-1 text-sm font-semibold text-danger">
          {errors.join(" ")}
        </p>
      ) : null}
    </div>
  );
}
