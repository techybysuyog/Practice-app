import { useState } from 'react';
import { signInWithPopup } from 'firebase/auth';
import { ArrowRight, Wheat } from 'lucide-react';
import { auth, googleProvider } from '../firebase';

interface AuthGateProps {
  onError?: (message: string) => void;
}

export function AuthGate({ onError }: AuthGateProps) {
  const [signingIn, setSigningIn] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  async function handleGoogleSignIn() {
    setSigningIn(true);
    setLocalError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const msg =
        err instanceof Error && err.message.includes('popup-closed-by-user')
          ? 'Sign-in was canceled before finishing.'
          : 'Could not sign in with Google. Please allow pop-ups and try again.';
      setLocalError(msg);
      onError?.(msg);
    } finally {
      setSigningIn(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#F4F2EE] grid lg:grid-cols-2">
      {/* Left editorial photography panel */}
      <div className="relative hidden lg:flex flex-col justify-between overflow-hidden bg-[#14231F]">
        {!imgFailed ? (
          <img
            src="/src/assets/images/bakery_hero_counter_1798525201358.jpg"
            alt="Sunlit artisan bakery counter with sourdough loaves and croissants"
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="absolute inset-0 h-full w-full object-cover"
          />
        ) : (
          <div className="absolute inset-0 bg-gradient-to-br from-[#1A3A32] via-[#14231F] to-[#0B1512] flex items-center justify-center">
            <Wheat className="w-20 h-20 text-[#2E554B]" />
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-[#0D1A16]/85 via-[#0D1A16]/30 to-[#0D1A16]/35" />

        <div className="relative z-10 p-10">
          <span className="font-display text-2xl font-semibold tracking-tight text-white">
            Crumb &amp; Ledger
          </span>
        </div>

        <div className="relative z-10 p-10 max-w-lg">
          <p className="font-display text-3xl leading-tight font-medium text-white text-balance mb-4">
            Clear daily books for every loaf baked and every kilo milled.
          </p>
          <div className="flex items-center gap-3 text-sm text-[#DDE6E2]">
            <span>Daily ₹ sales</span>
            <span aria-hidden="true">·</span>
            <span>Ingredient cost ratios</span>
            <span aria-hidden="true">·</span>
            <span>Private cloud ledger</span>
          </div>
        </div>
      </div>

      {/* Right clean sign-in panel */}
      <div className="flex flex-col justify-between p-8 sm:p-12 lg:p-16 bg-white">
        <div className="lg:hidden">
          <span className="font-display text-xl font-semibold tracking-tight text-[#14231F]">
            Crumb &amp; Ledger
          </span>
        </div>

        <div className="my-auto w-full max-w-sm mx-auto">
          <p className="text-xs font-medium text-[#0F766E] mb-3">Bakery financial workspace</p>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#14231F] text-balance mb-4">
            Sign in to your bakery ledger
          </h1>
          <p className="text-[15px] text-[#5A645F] leading-relaxed mb-8">
            Track counter sales, wholesale invoices, ingredient supplier pricing, and net margins in Indian Rupees (₹) from one private dashboard.
          </p>

          {localError && (
            <div className="mb-5 p-3.5 text-sm text-[#912018] bg-[#FEF3F2] border border-[#FECDCA] rounded-lg">
              {localError}
            </div>
          )}

          <button
            type="button"
            onClick={handleGoogleSignIn}
            disabled={signingIn}
            className="w-full h-12 px-5 inline-flex items-center justify-center gap-3 text-sm font-medium text-white bg-[#1A3A32] rounded-lg hover:bg-[#122A24] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1A3A32] focus-visible:ring-offset-2 disabled:opacity-60 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <span>{signingIn ? 'Opening Google sign-in...' : 'Continue with Google'}</span>
            {!signingIn && <ArrowRight className="w-4 h-4" />}
          </button>

          <div className="mt-8 pt-6 border-t border-[#E4DFD5] grid grid-cols-3 gap-4">
            <div>
              <p className="font-mono text-sm font-medium text-[#0F766E] tabular-nums">Income</p>
              <p className="text-xs text-[#5A645F] mt-0.5">Counter &amp; UPI</p>
            </div>
            <div>
              <p className="font-mono text-sm font-medium text-[#C27803] tabular-nums">Costs</p>
              <p className="text-xs text-[#5A645F] mt-0.5">Ingredients &amp; bills</p>
            </div>
            <div>
              <p className="font-mono text-sm font-medium text-[#14231F] tabular-nums">Margins</p>
              <p className="text-xs text-[#5A645F] mt-0.5">Daily net profit</p>
            </div>
          </div>
        </div>

        <p className="text-xs text-[#8D9691]">
          Your bakery entries are private and accessible only to your signed-in Google account.
        </p>
      </div>
    </div>
  );
}
