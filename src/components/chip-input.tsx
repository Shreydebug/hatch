"use client";

import { useId, useState, type KeyboardEvent } from "react";
import { X } from "lucide-react";

export function ChipInput({
  value,
  onChange,
  suggestions = [],
  placeholder = "Add and press Enter",
  max = 10,
  id,
  ariaLabel,
}: {
  value: string[];
  onChange: (next: string[]) => void;
  suggestions?: readonly string[];
  placeholder?: string;
  max?: number;
  id?: string;
  ariaLabel?: string;
}) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const [draft, setDraft] = useState("");

  function add(raw: string) {
    const clean = raw.trim().replace(/\s+/g, " ").slice(0, 30);
    if (!clean) return;
    if (value.some((item) => item.toLowerCase() === clean.toLowerCase())) {
      setDraft("");
      return;
    }
    if (value.length >= max) return;
    onChange([...value, clean]);
    setDraft("");
  }

  function remove(target: string) {
    onChange(value.filter((item) => item !== target));
  }

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Enter" || event.key === ",") {
      event.preventDefault();
      add(draft);
    } else if (event.key === "Backspace" && !draft && value.length) {
      onChange(value.slice(0, -1));
    }
  }

  const remaining = suggestions.filter(
    (suggestion) =>
      !value.some((item) => item.toLowerCase() === suggestion.toLowerCase()),
  );

  return (
    <div>
      <div className="chip-input">
        {value.map((item) => (
          <span className="tag" key={item}>
            {item}
            <button
              type="button"
              className="tag-remove"
              onClick={() => remove(item)}
              aria-label={`Remove ${item}`}
            >
              <X size={10} />
            </button>
          </span>
        ))}
        <input
          id={inputId}
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={onKeyDown}
          onBlur={() => {
            if (draft.trim()) add(draft);
          }}
          placeholder={value.length >= max ? `Limit of ${max} reached` : placeholder}
          aria-label={ariaLabel ?? "Add a tag"}
          maxLength={30}
          disabled={value.length >= max}
        />
      </div>
      {remaining.length ? (
        <div className="tech-suggestions" aria-label="Suggestions">
          {remaining.slice(0, 14).map((suggestion) => (
            <button
              type="button"
              key={suggestion}
              className="tech-suggestion"
              onClick={() => add(suggestion)}
            >
              {suggestion}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
