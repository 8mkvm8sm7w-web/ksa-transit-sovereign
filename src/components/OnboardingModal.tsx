import { AlertOctagon, Navigation, Plane, TrainFront } from 'lucide-react';
import { useGameStore } from '../store/useGameStore';

interface OnboardingModalProps {
  onToast: (msg: string) => void;
}

export function OnboardingModal({ onToast }: OnboardingModalProps) {
  const onboardingCompleted = useGameStore((s) => s.onboardingCompleted);
  const completeOnboardingWithStrategy = useGameStore((s) => s.completeOnboardingWithStrategy);

  if (onboardingCompleted) return null;

  return (
    <div
      id="onboarding-modal"
      className="absolute inset-0 z-50 flex items-end justify-center bg-black/75 p-3 backdrop-blur-md sm:items-center"
    >
      <div className="w-full max-w-[406px] rounded-3xl border border-white/15 bg-[#0B1014] p-5 shadow-[0_24px_60px_rgba(0,0,0,0.85)]">
        <div className="flex items-center gap-2 text-xs font-bold text-[#D4AF37]">
          <AlertOctagon className="h-4 w-4 text-[#E53935]" />
          <span>إيجاز القيادة السيادية — خط أساس 2025/2026</span>
        </div>

        <h1 className="mt-2 text-lg font-bold leading-snug text-white">
          محور المملكة: إستراتيجية النقل الوطني
        </h1>

        <p className="mt-2 text-xs leading-relaxed text-slate-300">
          تتسلم اليوم قيادة منظومة النقل والخدمات اللوجستية أمام اختناقات حقيقية موثقة:{' '}
          <strong className="text-[#E53935]">مطار المدينة المنورة تجاوز 137%</strong> من طاقته التصميمية، و
          <strong className="text-[#D4AF37]">ازدحام الرياض وصل 43.7%</strong> (10 ملايين رحلة يومياً)، وسط قفزة
          تاريخية لركاب القطارات إلى 156.4 مليون راكب. اختر قرارك السيادي الأول:
        </p>

        <div className="mt-4 space-y-2.5">
          <button
            id="onboard-opt-med"
            type="button"
            onClick={() => {
              completeOnboardingWithStrategy('med_airport_ppp');
              onToast('انطلقت التوسعة المرحلية لمطار المدينة المنورة بشراكة PPP وتحويل قطار الحرمين.');
            }}
            className="flex w-full items-start gap-3 rounded-2xl border border-[#D4AF37]/35 bg-[#141D26] p-3 text-right transition hover:border-[#D4AF37] active:scale-98"
          >
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#D4AF37]/15 text-[#D4AF37]">
              <Plane className="h-4 w-4" />
            </div>
            <div>
              <div className="text-xs font-bold text-white">
                1. فك اختناق مطار المدينة (137%) عبر شراكة PPP مرحلية
              </div>
              <div className="mt-0.5 text-[10px] leading-relaxed text-slate-400">
                يبقي 45% من المطار عاملاً مع تفعيل التحويل متعدد الوسائط عبر ينبع وجدة وقطار الحرمين السريع.
              </div>
            </div>
          </button>

          <button
            id="onboard-opt-ruh"
            type="button"
            onClick={() => {
              completeOnboardingWithStrategy('riyadh_metro_rings');
              onToast('تم إطلاق حزمة محاور الرياض الدائرية (SHC 301) وصفقة الـ 94 قطاراً لمترو الرياض.');
            }}
            className="flex w-full items-start gap-3 rounded-2xl border border-[#00875A]/45 bg-[#141D26] p-3 text-right transition hover:border-[#10B981] active:scale-98"
          >
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#00875A]/20 text-[#10B981]">
              <Navigation className="h-4 w-4" />
            </div>
            <div>
              <div className="text-xs font-bold text-white">
                2. معالجة ازدحام الرياض (43.7%) — الدائريات + توسعة المترو
              </div>
              <div className="mt-0.5 text-[10px] leading-relaxed text-slate-400">
                توسعة المحاور الدائرية وتقاطعات طريق الملك فهد وفق SHC 301 مع صفقة الـ 94 قطاراً ومحطة إكسبو 2030.
              </div>
            </div>
          </button>

          <button
            id="onboard-opt-landbridge"
            type="button"
            onClick={() => {
              completeOnboardingWithStrategy('landbridge_freight');
              onToast('تمت ترسية مشروع الجسر البري السعودي (1,500 كم) بنموذج شراكة القطاع الخاص PPP.');
            }}
            className="flex w-full items-start gap-3 rounded-2xl border border-[#00C2D1]/35 bg-[#141D26] p-3 text-right transition hover:border-[#00C2D1] active:scale-98"
          >
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#00C2D1]/15 text-[#00C2D1]">
              <TrainFront className="h-4 w-4" />
            </div>
            <div>
              <div className="text-xs font-bold text-white">
                3. إطلاق الجسر البري السعودي (1,500 كم) لسحب شاحنات طريق 40
              </div>
              <div className="mt-0.5 text-[10px] leading-relaxed text-slate-400">
                ربط ميناء جدة وينبع بالرياض والدمام بطاقة &gt;50 مليون طن/سنة ورفع تصنيف المملكة اللوجستي LPI.
              </div>
            </div>
          </button>
        </div>
      </div>
    </div>
  );
}
