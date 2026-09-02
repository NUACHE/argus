"use client";

import * as React from "react";
import { Plus } from "lucide-react";
import { Input } from "@/components/ui/input";

export function AddTodoInput({
  placeholder,
  onAdd,
  className,
}: {
  placeholder: string;
  onAdd: (title: string) => void;
  className?: string;
}) {
  const [value, setValue] = React.useState("");

  const submit = () => {
    const title = value.trim();
    if (!title) return;
    onAdd(title);
    setValue("");
  };

  return (
    <div className={className}>
      <div className="flex items-center gap-2 rounded-xl border border-border/70 px-3 py-2">
        <Plus className="h-4 w-4 shrink-0 text-muted-foreground" />
        <Input
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              submit();
            }
          }}
          placeholder={placeholder}
          className="h-6 border-0 p-0 shadow-none focus-visible:ring-0"
        />
      </div>
    </div>
  );
}
