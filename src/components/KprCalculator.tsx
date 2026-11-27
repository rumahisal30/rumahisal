import { useState } from 'react';
import { Calculator } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { calculateKPRMonthly, formatIDRFull } from '../utils/formatters';

interface KprCalculatorProps {
  defaultPrice: number;
}

export function KprCalculator({ defaultPrice }: KprCalculatorProps) {
  const { t } = useApp();
  const [price, setPrice] = useState<number>(defaultPrice || 2000000000);
  const [dpPercent, setDpPercent] = useState<number>(20);
  const [interestRate, setInterestRate] = useState<number>(6.75);
  const [tenorYears, setTenorYears] = useState<number>(15);

  const result = calculateKPRMonthly(price, dpPercent, interestRate, tenorYears);

  return (
    <section className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-5">
      <div className="flex items-center gap-2.5">
        <Calculator className="w-5 h-5 text-[#EA580C]" />
        <h2 className="text-lg font-bold text-[#0F2942]">{t.detail.kprTitle}</h2>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1.5">
            {t.detail.kprPrice}
          </label>
          <input
            type="number"
            min={0}
            step={50000000}
            value={price}
            onChange={(e) => setPrice(Math.max(0, Number(e.target.value)))}
            className="w-full min-h-[44px] px-3 py-2 text-sm border border-slate-200 rounded-lg font-mono-num focus:outline-none focus:ring-2 focus:ring-[#0F2942]"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1.5">
            {t.detail.kprDp} ({dpPercent}%)
          </label>
          <input
            type="range"
            min={10}
            max={60}
            step={5}
            value={dpPercent}
            onChange={(e) => setDpPercent(Number(e.target.value))}
            className="w-full accent-[#EA580C] mt-2"
          />
          <div className="text-xs text-slate-500 font-mono-num mt-1">
            {formatIDRFull(result.downPaymentAmount)}
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1.5">
            {t.detail.kprRate} (%)
          </label>
          <input
            type="number"
            min={1}
            max={20}
            step={0.25}
            value={interestRate}
            onChange={(e) => setInterestRate(Math.max(0, Number(e.target.value)))}
            className="w-full min-h-[44px] px-3 py-2 text-sm border border-slate-200 rounded-lg font-mono-num focus:outline-none focus:ring-2 focus:ring-[#0F2942]"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1.5">
            {t.detail.kprTenor}
          </label>
          <select
            value={tenorYears}
            onChange={(e) => setTenorYears(Number(e.target.value))}
            className="w-full min-h-[44px] px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-[#0F2942]"
          >
            {[5, 10, 15, 20, 25].map((yr) => (
              <option key={yr} value={yr}>
                {yr} {t.detail.kprYears}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 sm:p-5 grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div>
          <div className="text-xs text-slate-500">{t.detail.kprMonthly}</div>
          <div className="text-xl font-extrabold text-[#EA580C] font-mono-num mt-1">
            {formatIDRFull(result.monthlyInstallment)}
          </div>
        </div>
        <div>
          <div className="text-xs text-slate-500">{t.detail.kprLoan}</div>
          <div className="text-base font-bold text-[#0F2942] font-mono-num mt-1">
            {formatIDRFull(result.loanAmount)}
          </div>
        </div>
        <div>
          <div className="text-xs text-slate-500">{t.detail.kprTotalInterest}</div>
          <div className="text-base font-bold text-slate-700 font-mono-num mt-1">
            {formatIDRFull(result.totalInterest)}
          </div>
        </div>
      </div>

      <p className="text-xs text-slate-500 leading-relaxed">{t.detail.kprDisclaimer}</p>
    </section>
  );
}
