import React, { useEffect, useMemo, useState } from 'react';
import {
  BarChart3,
  Building2,
  Check,
  Copy,
  Edit3,
  Eye,
  Lock,
  LogOut,
  MessageCircle,
  Plus,
  Search,
  Settings,
  Trash2,
  Users,
} from 'lucide-react';
import { AdminListingForm } from '../components/AdminListingForm';
import { AdminSettingsPanel } from '../components/AdminSettingsPanel';
import { LeadsPanel } from '../components/LeadsPanel';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import {
  deleteListingAdmin,
  duplicateListingAdmin,
  fetchAllListingsAdmin,
  updateListingStatusAdmin,
} from '../services/propertyService';
import { Listing, ListingStatus } from '../types/property';
import { formatIDRCompact } from '../utils/formatters';
import { applySeoMetadata } from '../utils/seo';

type AdminTab = 'listings' | 'leads' | 'stats' | 'settings';

export function AdminPage() {
  const [authLoading, setAuthLoading] = useState(true);
  const [authenticated, setAuthenticated] = useState(false);
  const [previewAdminMode, setPreviewAdminMode] = useState(false);

  // Login form state
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [loginLoading, setLoginLoading] = useState(false);

  // 2FA challenge state
  const [mfaChallengeFactorId, setMfaChallengeFactorId] = useState('');
  const [mfaCode, setMfaCode] = useState('');

  // Dashboard state
  const [activeTab, setActiveTab] = useState<AdminTab>('listings');
  const [listings, setListings] = useState<Listing[]>([]);
  const [loadingListings, setLoadingListings] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<ListingStatus | ''>('');
  const [editingListing, setEditingListing] = useState<Listing | null>(null);
  const [creatingNew, setCreatingNew] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Listing | null>(null);
  const [copiedSqlNotice, setCopiedSqlNotice] = useState(false);

  useEffect(() => {
    applySeoMetadata({
      title: 'Admin Dashboard — rumahisal.com',
      description: 'Portal pengelolaan properti khusus admin rumahisal.com.',
    });
  }, []);

  const checkSession = async () => {
    if (!supabase || !isSupabaseConfigured) {
      setAuthLoading(false);
      return;
    }

    const { data: sessionData } = await supabase.auth.getSession();
    const session = sessionData.session;
    if (!session) {
      setAuthenticated(false);
      setAuthLoading(false);
      return;
    }

    // Check MFA assurance level
    const { data: aal } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
    if (aal && aal.nextLevel === 'aal2' && aal.currentLevel !== 'aal2') {
      const { data: factors } = await supabase.auth.mfa.listFactors();
      const verified = factors?.totp?.find((f) => f.status === 'verified');
      if (verified) {
        setMfaChallengeFactorId(verified.id);
        setAuthenticated(false);
        setAuthLoading(false);
        return;
      }
    }

    // Verify single-admin table authorization
    const { data: adminRow } = await supabase
      .from('admin_access')
      .select('user_id')
      .eq('user_id', session.user.id)
      .maybeSingle();

    if (!adminRow) {
      await supabase.auth.signOut();
      setLoginError('Akun ini tidak terdaftar sebagai admin tunggal.');
      setAuthenticated(false);
      setAuthLoading(false);
      return;
    }

    setAuthenticated(true);
    setAuthLoading(false);
  };

  useEffect(() => {
    void checkSession();
  }, []);

  const loadListings = async () => {
    setLoadingListings(true);
    try {
      const data = await fetchAllListingsAdmin();
      setListings(data);
    } catch {
      setListings([]);
    } finally {
      setLoadingListings(false);
    }
  };

  useEffect(() => {
    if (authenticated || previewAdminMode) {
      void loadListings();
    }
  }, [authenticated, previewAdminMode]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase) return;
    setLoginLoading(true);
    setLoginError('');

    try {
      const { error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (error) throw error;
      await checkSession();
    } catch (err) {
      setLoginError(
        err instanceof Error ? err.message : 'Email atau password salah.'
      );
    } finally {
      setLoginLoading(false);
    }
  };

  const handleVerifyMfaLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase || !mfaChallengeFactorId) return;
    setLoginLoading(true);
    setLoginError('');

    try {
      const { data: challenge, error: chErr } = await supabase.auth.mfa.challenge({
        factorId: mfaChallengeFactorId,
      });
      if (chErr) throw chErr;
      const { error: verErr } = await supabase.auth.mfa.verify({
        factorId: mfaChallengeFactorId,
        challengeId: challenge.id,
        code: mfaCode.trim(),
      });
      if (verErr) throw verErr;
      setMfaChallengeFactorId('');
      setMfaCode('');
      await checkSession();
    } catch (err) {
      setLoginError(err instanceof Error ? err.message : 'Kode 2FA tidak valid.');
    } finally {
      setLoginLoading(false);
    }
  };

  const handleLogout = async () => {
    if (supabase && isSupabaseConfigured) {
      await supabase.auth.signOut();
    }
    setAuthenticated(false);
    setPreviewAdminMode(false);
    setEditingListing(null);
    setCreatingNew(false);
  };

  const handleDuplicate = async (item: Listing) => {
    await duplicateListingAdmin(item);
    await loadListings();
  };

  const handleToggleSold = async (item: Listing) => {
    const nextStatus: ListingStatus =
      item.status === 'Terjual/Tersewa' ? 'Published' : 'Terjual/Tersewa';
    await updateListingStatusAdmin(item.id, nextStatus);
    await loadListings();
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    await deleteListingAdmin(deleteTarget.id);
    setDeleteTarget(null);
    await loadListings();
  };

  const filteredListings = useMemo(() => {
    return listings.filter((item) => {
      if (statusFilter && item.status !== statusFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return (
          item.title.toLowerCase().includes(q) ||
          item.city.toLowerCase().includes(q) ||
          item.district.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [listings, statusFilter, searchQuery]);

  const stats = useMemo(() => {
    const total = listings.length;
    const published = listings.filter((l) => l.status === 'Published').length;
    const totalViews = listings.reduce((acc, l) => acc + (l.views_count || 0), 0);
    const totalWhatsapp = listings.reduce((acc, l) => acc + (l.whatsapp_clicks || 0), 0);
    return { total, published, totalViews, totalWhatsapp };
  }, [listings]);

  if (authLoading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center text-sm text-slate-600">
        Memuat portal admin...
      </div>
    );
  }

  // Login or Supabase Setup Gate
  if (!authenticated && !previewAdminMode) {
    return (
      <div className="bg-slate-50 min-h-[calc(100vh-4rem)] py-12 px-4">
        <div className="max-w-md mx-auto bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-6">
          <div className="space-y-1.5">
            <div className="w-10 h-10 rounded-xl bg-forest text-white flex items-center justify-center mb-3">
              <Lock className="w-5 h-5" />
            </div>
            <h1 className="text-xl font-extrabold text-forest">Portal Admin Tunggal</h1>
            <p className="text-xs text-slate-500">
              Masuk khusus pemilik situs untuk mengelola daftar properti dan pengaturan.
            </p>
          </div>

          {!isSupabaseConfigured ? (
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-700 space-y-2 leading-relaxed">
                <p className="font-bold text-forest">
                  Konfigurasi Supabase Belum Terhubung
                </p>
                <p>
                  Untuk mengaktifkan database, storage foto, dan autentikasi admin tunggal:
                </p>
                <ol className="list-decimal pl-4 space-y-1">
                  <li>Buat proyek Supabase baru dan matikan public signup di Authentication.</li>
                  <li>
                    Jalankan skema SQL dari file <span className="font-mono-num">supabase/schema.sql</span>.
                  </li>
                  <li>
                    Tambahkan <span className="font-mono-num">VITE_SUPABASE_URL</span> dan{' '}
                    <span className="font-mono-num">VITE_SUPABASE_ANON_KEY</span> di Environment Variables hosting, lalu build ulang.
                  </li>
                </ol>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(
                      'Lihat file supabase/schema.sql di repositori proyek untuk skema lengkap RLS & Storage.'
                    );
                    setCopiedSqlNotice(true);
                    setTimeout(() => setCopiedSqlNotice(false), 2000);
                  }}
                  className="inline-flex items-center gap-1.5 text-clay font-semibold mt-1"
                >
                  {copiedSqlNotice ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedSqlNotice ? 'Catatan disalin' : 'Salin panduan lokasi schema.sql'}</span>
                </button>
              </div>

              <button
                type="button"
                onClick={() => setPreviewAdminMode(true)}
                className="w-full min-h-[46px] bg-clay hover:bg-clay-dark text-white text-sm font-bold rounded-xl transition-colors"
              >
                Buka Preview Dashboard Admin
              </button>
            </div>
          ) : mfaChallengeFactorId ? (
            <form onSubmit={handleVerifyMfaLogin} className="space-y-4">
              {loginError && (
                <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
                  {loginError}
                </div>
              )}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Kode Verifikasi 2FA (Authenticator)
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  required
                  value={mfaCode}
                  onChange={(e) => setMfaCode(e.target.value)}
                  placeholder="6 digit kode"
                  className="w-full min-h-[46px] px-3 text-base font-mono-num border border-slate-200 rounded-xl"
                />
              </div>
              <button
                type="submit"
                disabled={loginLoading}
                className="w-full min-h-[46px] bg-clay hover:bg-clay-dark text-white text-sm font-bold rounded-xl"
              >
                {loginLoading ? 'Memverifikasi...' : 'Verifikasi 2FA'}
              </button>
            </form>
          ) : (
            <form onSubmit={handleLogin} className="space-y-4">
              {loginError && (
                <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
                  {loginError}
                </div>
              )}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Email Admin
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@domain.com"
                  className="w-full min-h-[46px] px-3 text-sm border border-slate-200 rounded-xl"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Password
                </label>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Masukkan password admin"
                  className="w-full min-h-[46px] px-3 text-sm border border-slate-200 rounded-xl"
                />
              </div>
              <button
                type="submit"
                disabled={loginLoading}
                className="w-full min-h-[46px] bg-forest hover:bg-[#163020] text-white text-sm font-bold rounded-xl transition-colors"
              >
                {loginLoading ? 'Memeriksa...' : 'Masuk ke Dashboard'}
              </button>
            </form>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="bg-slate-50 min-h-[calc(100vh-4rem)] pb-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
        {/* Top Admin Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
          <div>
            <h1 className="text-2xl font-extrabold text-forest">Dashboard Admin</h1>
            <p className="text-xs text-slate-500 mt-0.5">
              {previewAdminMode
                ? 'Mode Preview Lokal — perubahan tersimpan sementara hingga Supabase dihubungkan.'
                : 'Terhubung dengan Supabase (RLS Admin Aktif).'}
            </p>
          </div>
          <div className="flex items-center gap-2.5">
            {!creatingNew && !editingListing && (
              <button
                type="button"
                onClick={() => {
                  setActiveTab('listings');
                  setCreatingNew(true);
                }}
                className="min-h-[44px] inline-flex items-center gap-1.5 px-4 bg-clay hover:bg-clay-dark text-white text-xs sm:text-sm font-bold rounded-xl transition-colors"
              >
                <Plus className="w-4 h-4" />
                <span>Tambah Properti</span>
              </button>
            )}
            <button
              type="button"
              onClick={handleLogout}
              className="min-h-[44px] inline-flex items-center gap-1.5 px-3.5 bg-white border border-slate-200 hover:border-slate-300 text-slate-700 text-xs font-semibold rounded-xl"
            >
              <LogOut className="w-4 h-4" />
              <span>Keluar</span>
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        {!creatingNew && !editingListing && (
          <div className="inline-flex items-center p-1 bg-white border border-slate-200 rounded-xl overflow-x-auto max-w-full">
            <button
              type="button"
              onClick={() => setActiveTab('listings')}
              className={`min-h-[40px] inline-flex items-center gap-2 px-4 text-xs sm:text-sm font-semibold rounded-lg whitespace-nowrap ${
                activeTab === 'listings'
                  ? 'bg-forest text-white'
                  : 'text-slate-600 hover:text-forest'
              }`}
            >
              <Building2 className="w-4 h-4" />
              <span>Daftar Properti</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('leads')}
              className={`min-h-[40px] inline-flex items-center gap-2 px-4 text-xs sm:text-sm font-semibold rounded-lg whitespace-nowrap ${
                activeTab === 'leads'
                  ? 'bg-forest text-white'
                  : 'text-slate-600 hover:text-forest'
              }`}
            >
              <Users className="w-4 h-4" />
              <span>Calon Pembeli</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('stats')}
              className={`min-h-[40px] inline-flex items-center gap-2 px-4 text-xs sm:text-sm font-semibold rounded-lg whitespace-nowrap ${
                activeTab === 'stats'
                  ? 'bg-forest text-white'
                  : 'text-slate-600 hover:text-forest'
              }`}
            >
              <BarChart3 className="w-4 h-4" />
              <span>Statistik</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('settings')}
              className={`min-h-[40px] inline-flex items-center gap-2 px-4 text-xs sm:text-sm font-semibold rounded-lg whitespace-nowrap ${
                activeTab === 'settings'
                  ? 'bg-forest text-white'
                  : 'text-slate-600 hover:text-forest'
              }`}
            >
              <Settings className="w-4 h-4" />
              <span>Pengaturan & 2FA</span>
            </button>
          </div>
        )}

        {/* Active View */}
        {creatingNew || editingListing ? (
          <AdminListingForm
            initialListing={editingListing}
            onCancel={() => {
              setCreatingNew(false);
              setEditingListing(null);
            }}
            onSaved={async () => {
              setCreatingNew(false);
              setEditingListing(null);
              await loadListings();
            }}
          />
        ) : activeTab === 'settings' ? (
          <AdminSettingsPanel />
        ) : activeTab === 'leads' ? (
          <LeadsPanel />
        ) : activeTab === 'stats' ? (
          <div className="space-y-6">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white border border-slate-200 rounded-xl p-5">
                <div className="text-xs text-slate-500">Total Listing</div>
                <div className="text-2xl font-extrabold text-forest font-mono-num mt-1">
                  {stats.total}
                </div>
              </div>
              <div className="bg-white border border-slate-200 rounded-xl p-5">
                <div className="text-xs text-slate-500">Published</div>
                <div className="text-2xl font-extrabold text-emerald-700 font-mono-num mt-1">
                  {stats.published}
                </div>
              </div>
              <div className="bg-white border border-slate-200 rounded-xl p-5">
                <div className="text-xs text-slate-500">Total Views</div>
                <div className="text-2xl font-extrabold text-forest font-mono-num mt-1">
                  {stats.totalViews.toLocaleString('id-ID')}
                </div>
              </div>
              <div className="bg-white border border-slate-200 rounded-xl p-5">
                <div className="text-xs text-slate-500">Klik WhatsApp</div>
                <div className="text-2xl font-extrabold text-clay font-mono-num mt-1">
                  {stats.totalWhatsapp.toLocaleString('id-ID')}
                </div>
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-200">
                <h2 className="text-base font-bold text-forest">
                  Performa per Properti
                </h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 text-xs text-slate-500 border-b border-slate-200">
                    <tr>
                      <th className="py-3 px-4 font-semibold">Properti</th>
                      <th className="py-3 px-4 font-semibold">Status</th>
                      <th className="py-3 px-4 font-semibold text-right">Views</th>
                      <th className="py-3 px-4 font-semibold text-right">Klik WhatsApp</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {[...listings]
                      .sort((a, b) => b.views_count - a.views_count)
                      .map((item) => (
                        <tr key={item.id} className="hover:bg-slate-50">
                          <td className="py-3 px-4">
                            <div className="font-semibold text-forest line-clamp-1">
                              {item.title}
                            </div>
                            <div className="text-xs text-slate-500">{item.city}</div>
                          </td>
                          <td className="py-3 px-4 text-xs font-medium">{item.status}</td>
                          <td className="py-3 px-4 text-right font-mono-num font-semibold text-forest">
                            {item.views_count}
                          </td>
                          <td className="py-3 px-4 text-right font-mono-num font-semibold text-clay">
                            {item.whatsapp_clicks}
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Search & Status Filter */}
            <div className="flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Cari judul, kota, atau kecamatan..."
                  className="w-full min-h-[44px] pl-10 pr-3 text-sm bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-forest"
                />
              </div>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as ListingStatus | '')}
                className="min-h-[44px] px-3 text-sm bg-white border border-slate-200 rounded-xl font-medium"
              >
                <option value="">Semua Status</option>
                <option value="Published">Published</option>
                <option value="Draft">Draft</option>
                <option value="Terjual/Tersewa">Terjual / Tersewa</option>
              </select>
            </div>

            {/* Listings Table / Mobile Cards */}
            {loadingListings ? (
              <div className="bg-white border border-slate-200 rounded-xl p-8 text-center text-sm text-slate-500">
                Memuat daftar properti...
              </div>
            ) : filteredListings.length === 0 ? (
              <div className="bg-white border border-slate-200 rounded-xl p-8 text-center space-y-3">
                <p className="text-sm text-slate-600">Belum ada listing yang sesuai.</p>
                <button
                  type="button"
                  onClick={() => setCreatingNew(true)}
                  className="min-h-[44px] px-4 bg-clay text-white text-xs font-bold rounded-lg"
                >
                  Tambah Properti Pertama
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                {filteredListings.map((item) => (
                  <div
                    key={item.id}
                    className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                  >
                    <div className="flex items-start gap-3.5 min-w-0">
                      <img
                        src={
                          item.photos?.[0] ||
                          '/src/assets/images/hero_jakarta_residence_1795589226743.jpg'
                        }
                        alt={item.title}
                        referrerPolicy="no-referrer"
                        className="w-20 h-16 rounded-lg object-cover bg-slate-100 shrink-0"
                      />
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500">
                          <span
                            className={`font-semibold ${
                              item.status === 'Published'
                                ? 'text-emerald-700'
                                : item.status === 'Draft'
                                  ? 'text-amber-700'
                                  : 'text-slate-600'
                            }`}
                          >
                            {item.status}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{item.listing_type}</span>
                          <span aria-hidden="true">·</span>
                          <span>{item.property_type}</span>
                          {item.featured ? (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="text-clay font-semibold">Pilihan</span>
                            </>
                          ) : null}
                        </div>
                        <h3 className="text-sm font-bold text-forest truncate">
                          {item.title}
                        </h3>
                        <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500">
                          <span className="font-mono-num font-semibold text-forest">
                            {formatIDRCompact(item.price, item.rent_period)}
                          </span>
                          <span>{item.city}</span>
                          <span className="inline-flex items-center gap-1 font-mono-num">
                            <Eye className="w-3.5 h-3.5" />
                            {item.views_count}
                          </span>
                          <span className="inline-flex items-center gap-1 font-mono-num">
                            <MessageCircle className="w-3.5 h-3.5" />
                            {item.whatsapp_clicks}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Quick Actions */}
                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => setEditingListing(item)}
                        className="min-h-[40px] inline-flex items-center gap-1.5 px-3 text-xs font-semibold text-forest bg-slate-100 hover:bg-slate-200 rounded-lg"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        <span>Edit</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleDuplicate(item)}
                        className="min-h-[40px] inline-flex items-center gap-1.5 px-3 text-xs font-semibold text-slate-700 border border-slate-200 hover:bg-slate-50 rounded-lg"
                      >
                        <Copy className="w-3.5 h-3.5" />
                        <span>Duplikat</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleToggleSold(item)}
                        className="min-h-[40px] inline-flex items-center gap-1.5 px-3 text-xs font-semibold text-slate-700 border border-slate-200 hover:bg-slate-50 rounded-lg"
                      >
                        <span>
                          {item.status === 'Terjual/Tersewa'
                            ? 'Tayangkan Kembali'
                            : 'Tandai Terjual/Tersewa'}
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(item)}
                        aria-label="Hapus properti"
                        className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center text-red-600 border border-red-200 hover:bg-red-50 rounded-lg"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Confirm Delete Modal */}
      {deleteTarget && (
        <div
          className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 space-y-4">
            <h3 className="text-base font-bold text-forest">Hapus Properti?</h3>
            <p className="text-sm text-slate-600">
              Properti <span className="font-semibold">{deleteTarget.title}</span> akan dihapus permanen.
            </p>
            <div className="flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="min-h-[44px] px-4 text-xs font-semibold text-slate-700 border border-slate-200 rounded-lg"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => void handleConfirmDelete()}
                className="min-h-[44px] px-4 text-xs font-bold text-white bg-red-600 hover:bg-red-700 rounded-lg"
              >
                Hapus
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
