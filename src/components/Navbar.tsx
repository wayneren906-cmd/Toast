"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

interface NavbarProps {
  title?: string;
  actions?: React.ReactNode;
  showNav?: boolean;
}

export function Navbar({ title, actions, showNav = true }: NavbarProps) {
  const router = useRouter();
  const [loggedIn, setLoggedIn] = useState(false);

  useEffect(() => {
    setLoggedIn(!!localStorage.getItem("token"));
  }, []);

  const handleLogout = () => {
    localStorage.removeItem("token");
    setLoggedIn(false);
    router.push("/");
  };

  return (
    <nav className="flex items-center justify-between px-5 py-2.5 bg-white/72 backdrop-blur-[20px] border-b-[0.5px] border-[rgba(0,0,0,0.08)]">
      <Link href="/" className="text-lg font-bold text-apple-black tracking-[-0.3px]">
        MindFlow
      </Link>

      {title && (
        <span className="text-sm font-semibold text-apple-black absolute left-1/2 -translate-x-1/2">
          {title}
        </span>
      )}

      <div className="flex items-center gap-5 text-sm text-[#666]">
        {showNav && (
          <>
            {loggedIn && <Link href="/my" className="transition-colors duration-200 hover:text-apple-black">我的导图</Link>}
            {loggedIn ? (
              <button onClick={handleLogout} className="text-sm text-[#666] transition-colors duration-200 hover:text-apple-black">
                退出
              </button>
            ) : (
              <Link href="/login" className="px-4 py-1.5 bg-apple-black text-white rounded-pill text-[13px] font-medium transition-opacity duration-200 hover:opacity-80">
                登录
              </Link>
            )}
          </>
        )}
        {actions}
      </div>
    </nav>
  );
}
