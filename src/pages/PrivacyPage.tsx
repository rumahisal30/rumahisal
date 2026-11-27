import { useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { applySeoMetadata } from '../utils/seo';

export function PrivacyPage() {
  const { lang, siteSettings } = useApp();

  useEffect(() => {
    applySeoMetadata({
      title: `${lang === 'id' ? 'Kebijakan Privasi' : 'Privacy Policy'} — ${
        siteSettings.site_name
      }`,
      description: `Kebijakan privasi dan pengelolaan data pengunjung di ${siteSettings.site_name}.`,
    });
  }, [lang, siteSettings.site_name]);

  return (
    <div className="bg-slate-50 min-h-[calc(100vh-4rem)] py-12">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-10 space-y-6">
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0F2942]">
            {lang === 'id' ? 'Kebijakan Privasi' : 'Privacy Policy'}
          </h1>

          {lang === 'id' ? (
            <div className="space-y-4 text-sm sm:text-base text-slate-700 leading-relaxed">
              <p>
                {siteSettings.site_name} menghormati privasi setiap pengunjung. Pengunjung publik
                dapat menelusuri seluruh daftar properti tanpa perlu membuat akun atau masuk.
              </p>
              <h2 className="text-lg font-bold text-[#0F2942] pt-2">
                1. Data yang Tersimpan di Browser
              </h2>
              <p>
                Fitur simpan properti favorit dan pilihan bahasa (Indonesia/Inggris) disimpan secara
                lokal pada penyimpanan browser Anda (localStorage) dan tidak dikirimkan ke pihak
                ketiga.
              </p>
              <h2 className="text-lg font-bold text-[#0F2942] pt-2">
                2. Statistik Anonim
              </h2>
              <p>
                Kami mencatat jumlah kunjungan halaman properti dan klik tombol WhatsApp secara
                agregat tanpa mengumpulkan identitas pribadi pengunjung.
              </p>
              <h2 className="text-lg font-bold text-[#0F2942] pt-2">
                3. Komunikasi Melalui WhatsApp & Telepon
              </h2>
              <p>
                Saat Anda menekan tombol Chat WhatsApp atau Telepon, komunikasi berlangsung langsung
                antara Anda dan tim konsultan kami sesuai kebijakan privasi penyedia layanan terkait.
              </p>
              <h2 className="text-lg font-bold text-[#0F2942] pt-2">4. Kontak</h2>
              <p>
                Pertanyaan mengenai kebijakan privasi dapat dikirimkan ke {siteSettings.email} atau
                kantor kami di {siteSettings.office_address}.
              </p>
            </div>
          ) : (
            <div className="space-y-4 text-sm sm:text-base text-slate-700 leading-relaxed">
              <p>
                {siteSettings.site_name} respects visitor privacy. Public visitors can browse all
                property listings without creating an account or logging in.
              </p>
              <h2 className="text-lg font-bold text-[#0F2942] pt-2">
                1. Browser Local Storage
              </h2>
              <p>
                Saved favorite listings and language preferences are stored locally in your
                browser and are never transmitted to third-party trackers.
              </p>
              <h2 className="text-lg font-bold text-[#0F2942] pt-2">
                2. Aggregate Statistics
              </h2>
              <p>
                We record aggregate listing view counts and WhatsApp button clicks without
                identifying individual visitors.
              </p>
              <h2 className="text-lg font-bold text-[#0F2942] pt-2">3. Contact</h2>
              <p>
                For privacy inquiries, please contact {siteSettings.email} or visit{' '}
                {siteSettings.office_address}.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
