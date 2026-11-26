import type { ReactNode } from 'react';

interface LoginBackdropProps {
  children: ReactNode;
}

export default function LoginBackdrop({ children }: LoginBackdropProps) {
  return (
    <div className="relative min-h-screen w-full overflow-hidden bg-[#02081c] flex items-center justify-center lg:justify-end px-4 py-8 sm:px-8 lg:pr-16 xl:pr-24">
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-cover bg-left bg-no-repeat"
        style={{ backgroundImage: "url('/login-bg.jpg')" }}
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-[#02081c]/65 lg:bg-transparent lg:bg-gradient-to-r lg:from-[#02081c]/10 lg:via-[#02081c]/35 lg:to-[#02081c]/80"
      />
      <div className="relative z-10 w-full max-w-md">{children}</div>
    </div>
  );
}
