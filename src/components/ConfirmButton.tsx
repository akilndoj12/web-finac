"use client";

/** Buton brenda një <form> që kërkon konfirmim para se të dërgohet. */
export default function ConfirmButton({
  children,
  message,
  className = "btn danger small",
}: {
  children: React.ReactNode;
  message: string;
  className?: string;
}) {
  return (
    <button
      type="submit"
      className={className}
      onClick={(e) => {
        if (!window.confirm(message)) e.preventDefault();
      }}
    >
      {children}
    </button>
  );
}
