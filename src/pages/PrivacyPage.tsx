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
          <h1 className="text-2xl sm:text-3xl font-extrabold text-forest">
            {lang === 'id' ? 'Kebijakan Privasi' : 'Privacy Policy'}
          </h1>

          {lang === 'id' ? (
            <div className="space-y-4 text-sm sm:text-base text-slate-700 leading-relaxed">
              <p>
                {siteSettings.site_name} menghormati privasi setiap pengunjung. Pengunjung publik
                dapat menelusuri seluruh daftar properti tanpa perlu membuat akun atau masuk.
              </p>
              <h2 className="text-lg font-bold text-forest pt-2">
                1. Data yang Tersimpan di Browser
              </h2>
              <p>
                Fitur simpan properti favorit dan pilihan bahasa (Indonesia/Inggris) disimpan secara
                lokal pada penyimpanan browser Anda (localStorage) dan tidak dikirimkan ke pihak
                ketiga.
              </p>
              <h2 className="text-lg font-bold text-forest pt-2">
                2. Statistik Anonim
              </h2>
              <p>
                Kami mencatat jumlah kunjungan halaman properti dan klik tombol WhatsApp secara
                agregat tanpa mengumpulkan identitas pribadi pengunjung. Agar satu pengunjung tidak
                dihitung berkali-kali, kami menyimpan sidik satu arah (hash) dari kombinasi alamat IP
                dan jenis browser selama maksimal 2 hari. Alamat IP aslinya tidak disimpan.
              </p>
              <h2 className="text-lg font-bold text-forest pt-2">
                3. Komunikasi Melalui WhatsApp & Telepon
              </h2>
              <p>
                Saat Anda menekan tombol Chat WhatsApp atau Telepon, komunikasi berlangsung langsung
                antara Anda dan tim konsultan kami sesuai kebijakan privasi penyedia layanan terkait.
              </p>
              <h2 className="text-lg font-bold text-forest pt-2">
                4. Formulir &ldquo;Kabari Aku&rdquo;
              </h2>
              <p>
                Jika Anda mengisi formulir tersebut, kami menyimpan nama, nomor WhatsApp, dan
                keterangan yang Anda tulis (budget, area, catatan) untuk menghubungi Anda soal
                properti yang cocok. Data ini hanya dapat dilihat oleh pemilik situs, tidak dijual
                atau dibagikan ke pihak lain, dan dapat dihapus kapan saja dengan menghubungi kami.
              </p>
              <h2 className="text-lg font-bold text-forest pt-2">5. Kontak</h2>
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
              <h2 className="text-lg font-bold text-forest pt-2">
                1. Browser Local Storage
              </h2>
              <p>
                Saved favorite listings and language preferences are stored locally in your
                browser and are never transmitted to third-party trackers.
              </p>
              <h2 className="text-lg font-bold text-forest pt-2">
                2. Aggregate Statistics
              </h2>
              <p>
                We record aggregate listing view counts and WhatsApp button clicks without
                identifying individual visitors. To avoid counting one visitor repeatedly, we keep
                a one-way hash of the IP address and browser type for at most 2 days. The raw IP
                address is not stored.
              </p>
              <h2 className="text-lg font-bold text-forest pt-2">
                3. &ldquo;Notify Me&rdquo; Form
              </h2>
              <p>
                If you fill in this form, we store your name, WhatsApp number, and the details you
                write (budget, area, notes) to contact you about suitable properties. This data is
                visible only to the site owner, is never sold or shared with third parties, and can
                be deleted at any time on request.
              </p>
              <h2 className="text-lg font-bold text-forest pt-2">4. Contact</h2>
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
