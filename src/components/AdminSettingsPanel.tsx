import React, { useEffect, useState } from 'react';
import { CheckCircle2, KeyRound, Loader2, ShieldCheck, Upload } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import {
  updateSiteSettingsAdmin,
  uploadPropertyPhoto,
} from '../services/propertyService';
import { SiteSettings } from '../types/property';
import { compressImageFile } from '../utils/imageCompression';

export function AdminSettingsPanel() {
  const { siteSettings, refreshSiteSettings } = useApp();

  const [form, setForm] = useState<SiteSettings>(siteSettings);
  const [saving, setSaving] = useState(false);
  const [savedToast, setSavedToast] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [uploadingLogo, setUploadingLogo] = useState(false);

  // MFA / 2FA state
  const [mfaFactors, setMfaFactors] = useState<Array<{ id: string; status: string }>>([]);
  const [enrollingMfa, setEnrollingMfa] = useState(false);
  const [mfaQrSvg, setMfaQrSvg] = useState('');
  const [mfaSecret, setMfaSecret] = useState('');
  const [mfaFactorId, setMfaFactorId] = useState('');
  const [mfaVerifyCode, setMfaVerifyCode] = useState('');
  const [mfaStatusMsg, setMfaStatusMsg] = useState('');

  // Strong password update
  const [newPassword, setNewPassword] = useState('');
  const [passwordMsg, setPasswordMsg] = useState('');

  useEffect(() => {
    setForm(siteSettings);
  }, [siteSettings]);

  const loadMfaFactors = async () => {
    if (!supabase || !isSupabaseConfigured) return;
    const { data } = await supabase.auth.mfa.listFactors();
    if (data?.totp) {
      setMfaFactors(
        data.totp.map((f) => ({ id: f.id, status: f.status }))
      );
    }
  };

  useEffect(() => {
    void loadMfaFactors();
  }, []);

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setErrorMsg('');
    setSavedToast(false);

    try {
      await updateSiteSettingsAdmin(form);
      await refreshSiteSettings();
      setSavedToast(true);
      setTimeout(() => setSavedToast(false), 3000);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal menyimpan pengaturan.');
    } finally {
      setSaving(false);
    }
  };

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingLogo(true);
    setErrorMsg('');
    try {
      const compressed = await compressImageFile(file);
      const url = await uploadPropertyPhoto(compressed.file);
      URL.revokeObjectURL(compressed.previewUrl);
      setForm((prev) => ({ ...prev, logo_url: url }));
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal mengunggah logo.');
    } finally {
      setUploadingLogo(false);
      e.target.value = '';
    }
  };

  const handleStartMfaEnroll = async () => {
    if (!supabase) return;
    setEnrollingMfa(true);
    setMfaStatusMsg('');
    try {
      const { data, error } = await supabase.auth.mfa.enroll({
        factorType: 'totp',
        friendlyName: 'rumahisal.com Admin Authenticator',
      });
      if (error) throw error;
      if (data) {
        setMfaFactorId(data.id);
        setMfaQrSvg(data.totp.qr_code);
        setMfaSecret(data.totp.secret);
      }
    } catch (err) {
      setMfaStatusMsg(err instanceof Error ? err.message : 'Gagal memulai aktivasi 2FA.');
    } finally {
      setEnrollingMfa(false);
    }
  };

  const handleVerifyMfaEnroll = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase || !mfaFactorId) return;
    setMfaStatusMsg('');
    try {
      const { data: challenge, error: chErr } = await supabase.auth.mfa.challenge({
        factorId: mfaFactorId,
      });
      if (chErr) throw chErr;
      const { error: verErr } = await supabase.auth.mfa.verify({
        factorId: mfaFactorId,
        challengeId: challenge.id,
        code: mfaVerifyCode.trim(),
      });
      if (verErr) throw verErr;
      setMfaQrSvg('');
      setMfaSecret('');
      setMfaVerifyCode('');
      setMfaStatusMsg('Autentikasi Dua Faktor (2FA) berhasil diaktifkan.');
      await loadMfaFactors();
    } catch (err) {
      setMfaStatusMsg(err instanceof Error ? err.message : 'Kode 2FA tidak valid.');
    }
  };

  const handleDisableMfa = async (factorId: string) => {
    if (!supabase) return;
    setMfaStatusMsg('');
    const { error } = await supabase.auth.mfa.unenroll({ factorId });
    if (error) {
      setMfaStatusMsg(error.message);
    } else {
      setMfaStatusMsg('2FA dinonaktifkan.');
      await loadMfaFactors();
    }
  };

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase) return;
    setPasswordMsg('');

    const hasUpper = /[A-Z]/.test(newPassword);
    const hasLower = /[a-z]/.test(newPassword);
    const hasDigit = /\d/.test(newPassword);
    if (newPassword.length < 10 || !hasUpper || !hasLower || !hasDigit) {
      setPasswordMsg(
        'Password harus minimal 10 karakter dengan huruf besar, huruf kecil, dan angka.'
      );
      return;
    }

    const { error } = await supabase.auth.updateUser({ password: newPassword });
    if (error) {
      setPasswordMsg(error.message);
    } else {
      setNewPassword('');
      setPasswordMsg('Password admin berhasil diperbarui.');
    }
  };

  const verifiedFactor = mfaFactors.find((f) => f.status === 'verified');

  return (
    <div className="space-y-8">
      {/* Site Settings Form */}
      <form
        onSubmit={handleSaveSettings}
        className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-5"
      >
        <div className="flex items-center justify-between gap-4 pb-3 border-b border-slate-100">
          <div>
            <h2 className="text-lg font-bold text-[#0F2942]">Pengaturan Situs & Kontak</h2>
            <p className="text-xs text-slate-500">
              Informasi ini tampil pada header, footer, tombol WhatsApp, dan halaman detail.
            </p>
          </div>
          {savedToast && (
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
              <CheckCircle2 className="w-4 h-4" />
              <span>Tersimpan</span>
            </span>
          )}
        </div>

        {errorMsg && (
          <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
            {errorMsg}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Nama Brand
            </label>
            <input
              type="text"
              value={form.site_name}
              onChange={(e) => setForm({ ...form, site_name: e.target.value })}
              className="w-full min-h-[44px] px-3 text-sm border border-slate-200 rounded-lg"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Tagline
            </label>
            <input
              type="text"
              value={form.tagline}
              onChange={(e) => setForm({ ...form, tagline: e.target.value })}
              className="w-full min-h-[44px] px-3 text-sm border border-slate-200 rounded-lg"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Nomor WhatsApp (Format 628xxx)
            </label>
            <input
              type="text"
              value={form.whatsapp_number}
              onChange={(e) => setForm({ ...form, whatsapp_number: e.target.value })}
              className="w-full min-h-[44px] px-3 text-sm font-mono-num border border-slate-200 rounded-lg"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Nomor Telepon
            </label>
            <input
              type="text"
              value={form.phone_number}
              onChange={(e) => setForm({ ...form, phone_number: e.target.value })}
              className="w-full min-h-[44px] px-3 text-sm font-mono-num border border-slate-200 rounded-lg"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Email Kontak
            </label>
            <input
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="w-full min-h-[44px] px-3 text-sm border border-slate-200 rounded-lg"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Logo Situs
            </label>
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={form.logo_url}
                onChange={(e) => setForm({ ...form, logo_url: e.target.value })}
                placeholder="URL Logo atau unggah gambar"
                className="flex-1 min-h-[44px] px-3 text-sm border border-slate-200 rounded-lg"
              />
              <label className="min-h-[44px] px-3 inline-flex items-center gap-1.5 bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-[#0F2942] rounded-lg cursor-pointer shrink-0">
                {uploadingLogo ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Upload className="w-4 h-4" />
                )}
                <span>Unggah</span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleLogoUpload}
                  className="hidden"
                />
              </label>
            </div>
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Alamat Kantor
            </label>
            <input
              type="text"
              value={form.office_address}
              onChange={(e) => setForm({ ...form, office_address: e.target.value })}
              className="w-full min-h-[44px] px-3 text-sm border border-slate-200 rounded-lg"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Teks Tentang Kami
            </label>
            <textarea
              rows={3}
              value={form.about_text}
              onChange={(e) => setForm({ ...form, about_text: e.target.value })}
              className="w-full p-3 text-sm border border-slate-200 rounded-lg"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Instagram URL
            </label>
            <input
              type="url"
              value={form.instagram_url}
              onChange={(e) => setForm({ ...form, instagram_url: e.target.value })}
              className="w-full min-h-[44px] px-3 text-sm border border-slate-200 rounded-lg"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Facebook URL
            </label>
            <input
              type="url"
              value={form.facebook_url}
              onChange={(e) => setForm({ ...form, facebook_url: e.target.value })}
              className="w-full min-h-[44px] px-3 text-sm border border-slate-200 rounded-lg"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              YouTube URL
            </label>
            <input
              type="url"
              value={form.youtube_url}
              onChange={(e) => setForm({ ...form, youtube_url: e.target.value })}
              className="w-full min-h-[44px] px-3 text-sm border border-slate-200 rounded-lg"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              TikTok URL
            </label>
            <input
              type="url"
              value={form.tiktok_url}
              onChange={(e) => setForm({ ...form, tiktok_url: e.target.value })}
              className="w-full min-h-[44px] px-3 text-sm border border-slate-200 rounded-lg"
            />
          </div>
        </div>

        <div className="pt-2 flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="min-h-[46px] px-6 inline-flex items-center gap-2 bg-[#EA580C] hover:bg-[#C2410C] text-white text-sm font-bold rounded-xl transition-colors"
          >
            {saving && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>Simpan Pengaturan</span>
          </button>
        </div>
      </form>

      {/* Admin Security & Optional 2FA */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-4">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-[#EA580C]" />
            <h3 className="text-base font-bold text-[#0F2942]">
              Autentikasi Dua Faktor (2FA)
            </h3>
          </div>

          {!isSupabaseConfigured ? (
            <p className="text-xs text-slate-600 leading-relaxed">
              Hubungkan proyek Supabase Anda untuk mengaktifkan 2FA TOTP (Google Authenticator / Authy) bagi akun admin.
            </p>
          ) : verifiedFactor ? (
            <div className="space-y-3">
              <p className="text-sm text-emerald-700 font-medium">
                2FA TOTP aktif pada akun admin ini.
              </p>
              <button
                type="button"
                onClick={() => void handleDisableMfa(verifiedFactor.id)}
                className="min-h-[44px] px-4 text-xs font-semibold text-red-600 border border-red-200 rounded-lg hover:bg-red-50"
              >
                Nonaktifkan 2FA
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              <p className="text-xs text-slate-600 leading-relaxed">
                Tambahkan lapisan keamanan ekstra dengan aplikasi Authenticator (TOTP) saat admin masuk.
              </p>

              {!mfaQrSvg ? (
                <button
                  type="button"
                  disabled={enrollingMfa}
                  onClick={handleStartMfaEnroll}
                  className="min-h-[44px] px-4 bg-[#0F2942] text-white text-xs font-semibold rounded-lg"
                >
                  {enrollingMfa ? 'Menyiapkan...' : 'Aktifkan 2FA Sekarang'}
                </button>
              ) : (
                <form onSubmit={handleVerifyMfaEnroll} className="space-y-3">
                  <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl inline-block">
                    <img
                      src={mfaQrSvg}
                      alt="QR Code 2FA"
                      className="w-40 h-40"
                    />
                  </div>
                  <div className="text-xs text-slate-600 font-mono-num break-all">
                    Secret: {mfaSecret}
                  </div>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      required
                      value={mfaVerifyCode}
                      onChange={(e) => setMfaVerifyCode(e.target.value)}
                      placeholder="Kode 6 digit"
                      className="flex-1 min-h-[44px] px-3 text-sm font-mono-num border border-slate-200 rounded-lg"
                    />
                    <button
                      type="submit"
                      className="min-h-[44px] px-4 bg-[#EA580C] text-white text-xs font-bold rounded-lg"
                    >
                      Verifikasi
                    </button>
                  </div>
                </form>
              )}
            </div>
          )}

          {mfaStatusMsg && (
            <p className="text-xs text-[#0F2942] font-medium">{mfaStatusMsg}</p>
          )}
        </section>

        <section className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-4">
          <div className="flex items-center gap-2">
            <KeyRound className="w-5 h-5 text-[#EA580C]" />
            <h3 className="text-base font-bold text-[#0F2942]">Perbarui Password Admin</h3>
          </div>

          {!isSupabaseConfigured ? (
            <p className="text-xs text-slate-600 leading-relaxed">
              Tersedia setelah proyek Supabase terhubung. Gunakan password minimal 10 karakter kombinasi huruf besar, kecil, dan angka.
            </p>
          ) : (
            <form onSubmit={handlePasswordChange} className="space-y-3">
              <input
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Password baru (min. 10 karakter)"
                className="w-full min-h-[44px] px-3 text-sm border border-slate-200 rounded-lg"
              />
              <button
                type="submit"
                className="min-h-[44px] px-4 bg-[#0F2942] text-white text-xs font-semibold rounded-lg"
              >
                Ubah Password
              </button>
              {passwordMsg && (
                <p className="text-xs text-slate-700 font-medium">{passwordMsg}</p>
              )}
            </form>
          )}
        </section>
      </div>
    </div>
  );
}
