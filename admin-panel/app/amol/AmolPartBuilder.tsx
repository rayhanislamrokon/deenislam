"use client";

import BookPageBuilder from "../books/BookPageBuilder";

export type AmolSubPage = {
  number: number;
  text?: string;
  markdown?: string;
};

export type AmolPart = {
  number: number;
  title?: string;
  description?: string;
  reference?: string;
  text?: string;
  markdown?: string;
  pages?: AmolSubPage[];
  confidence?: number;
  needsReview?: boolean;
};

type Props = {
  parts?: AmolPart[];
  pages?: AmolPart[];
  content: string;
  api: string;
  token: string;
  language: string;
  recordId: string;
  onMessage: (value: string) => void;
  onChange: (parts: AmolPart[], content: string) => void;
};

export default function AmolPartBuilder({
  parts,
  pages,
  content,
  ...props
}: Props) {
  return (
    <BookPageBuilder
      {...props}
      pages={parts || pages || []}
      content={content}
      kind="structured-book"
    />
  );
}
