import { useCallback, useEffect, useMemo, useState } from 'react';
import { Loader2, MessageCircle, Trash2 } from 'lucide-react';
import { BRAND } from '../data/brand';
import { deleteLeadAdmin, fetchLeadsAdmin, updateLeadStatusAdmin } from '../services/propertyService';
import type { Lead, LeadStatus } from '../types/property';

const STATUS_LABEL: Record<LeadStatus, string> = {
  baru: 'Baru',
  dihubungi: 'Sudah dihubungi',
  selesai: 'Selesai',
};

const SOURCE_LABEL: Record<string, string> = {
  kabari: 'Formulir Kabari',
  kuis: 'Kuis',
};

const FILTERS: ('semua' | LeadStatus)[] = ['semua', 'baru', 'dihubungi', 'selesai'];

/** Daftar calon pembeli dari formulir "Kabari aku": hubungi lewat WhatsApp, tandai status, atau hapus. */
export function LeadsPanel() {
  const [leads, setLeads] = useState<Lead[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState<'semua' | LeadStatus>('baru');
  const [confirmId, setConfirmId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setLeads(await fetchLeadsAdmin());
    } catch (err) {
      setError(
        err instanceof Error
          ? `${err.message}. Kalau pesannya soal tabel "leads", jalankan migrasi 003_leads.sql di Supabase.`
          : 'Gagal memuat data.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const counts = useMemo(
    () => ({
      semua: leads.length,
      baru: leads.filter((l) => l.status === 'baru').length,
      dihubungi: leads.filter((l) => l.status === 'dihubungi').length,
      selesai: leads.filter((l) => l.status === 'selesai').length,
    }),
    [leads]
  );

  const visible = filter === 'semua' ? leads : leads.filter((l) => l.status === filter);

  const changeStatus = async (id: string, status: LeadStatus) => {
    const prev = leads;
    setLeads((cur) => cur.map((l) => (l.id === id ? { ...l, status } : l)));
    try {
      await updateLeadStatusAdmin(id, status);
    } catch (err) {
      setLeads(prev);
      setError(err instanceof Error ? err.message : 'Gagal mengubah status.');
    }
  };

  const remove = async (id: string) => {
    try {
      await deleteLeadAdmin(id);
      setLeads((cur) => cur.filter((l) => l.id !== id));
      setConfirmId(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menghapus.');
    }
  };

  const waLink = (l: Lead) =>
    `https://wa.me/${l.whatsapp}?text=${encodeURIComponent(
      `Halo ${l.name}, ini ${BRAND.name} dari rumahisal.com. Makasih sudah isi formulir tadi. Boleh aku tanya-tanya sedikit soal rumah yang kamu cari?`
    )}`;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        {FILTERS.map((f) => (
          <button
            key={f}
            type="button"
            onClick={() => setFilter(f)}
            className={`min-h-[40px] px-4 text-xs sm:text-sm font-semibold rounded-full border cursor-pointer ${
              filter === f
                ? 'bg-forest text-white border-forest'
                : 'bg-white text-slate-600 border-slate-200 hover:border-forest'
            }`}
          >
            {f === 'semua' ? 'Semua' : STATUS_LABEL[f]} ({counts[f]})
          </button>
        ))}
        <button
          type="button"
          onClick={() => void load()}
          className="ml-auto min-h-[40px] px-4 text-xs sm:text-sm font-semibold text-clay cursor-pointer"
        >
          Muat ulang
        </button>
      </div>

      {error && (
        <p role="alert" className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg px-4 py-3">
          {error}
        </p>
      )}

      {loading ? (
        <div className="flex items-center gap-2 text-sm text-slate-500 py-8">
          <Loader2 className="w-4 h-4 animate-spin" /> Memuat...
        </div>
      ) : visible.length === 0 ? (
        <p className="text-sm text-slate-500 py-8 text-center bg-white border border-slate-200 rounded-xl">
          {leads.length === 0
            ? 'Belum ada yang mengisi formulir. Formulirnya ada di beranda, di bagian "Kabari aku".'
            : 'Tidak ada data di filter ini.'}
        </p>
      ) : (
        <ul className="space-y-3">
          {visible.map((l) => (
            <li key={l.id} className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="font-bold text-forest">{l.name}</p>
                  <p className="text-xs text-slate-500">
                    {new Date(l.created_at).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' })}
                    {' · '}
                    {SOURCE_LABEL[l.source] ?? l.source}
                    {l.listing_slug ? ` · ${l.listing_slug}` : ''}
                  </p>
                </div>
                <select
                  value={l.status}
                  onChange={(e) => void changeStatus(l.id, e.target.value as LeadStatus)}
                  aria-label={`Status ${l.name}`}
                  className="min-h-[40px] px-3 text-xs font-semibold border border-slate-200 rounded-lg bg-white"
                >
                  {(Object.keys(STATUS_LABEL) as LeadStatus[]).map((s) => (
                    <option key={s} value={s}>
                      {STATUS_LABEL[s]}
                    </option>
                  ))}
                </select>
              </div>

              <dl className="grid sm:grid-cols-2 gap-x-6 gap-y-1 text-sm">
                <div>
                  <dt className="inline text-slate-500">WhatsApp: </dt>
                  <dd className="inline font-mono-num text-slate-800">+{l.whatsapp}</dd>
                </div>
                {l.budget && (
                  <div>
                    <dt className="inline text-slate-500">Budget: </dt>
                    <dd className="inline text-slate-800">{l.budget}</dd>
                  </div>
                )}
                {l.area && (
                  <div>
                    <dt className="inline text-slate-500">Area: </dt>
                    <dd className="inline text-slate-800">{l.area}</dd>
                  </div>
                )}
              </dl>
              {l.note && <p className="text-sm text-slate-700 bg-cream rounded-lg px-3 py-2">{l.note}</p>}

              <div className="flex flex-wrap items-center gap-2">
                <a
                  href={waLink(l)}
                  target="_blank"
                  rel="noreferrer"
                  onClick={() => l.status === 'baru' && void changeStatus(l.id, 'dihubungi')}
                  className="min-h-[40px] inline-flex items-center gap-2 px-4 text-xs sm:text-sm font-semibold text-white bg-[#16A34A] hover:bg-[#15803D] rounded-lg"
                >
                  <MessageCircle className="w-4 h-4" /> Hubungi lewat WhatsApp
                </a>
                {confirmId === l.id ? (
                  <>
                    <button
                      type="button"
                      onClick={() => void remove(l.id)}
                      className="min-h-[40px] px-4 text-xs sm:text-sm font-semibold text-white bg-red-600 rounded-lg cursor-pointer"
                    >
                      Ya, hapus
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmId(null)}
                      className="min-h-[40px] px-4 text-xs sm:text-sm font-semibold text-slate-600 cursor-pointer"
                    >
                      Batal
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmId(l.id)}
                    aria-label={`Hapus ${l.name}`}
                    className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center text-red-600 border border-red-200 rounded-lg hover:bg-red-50 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
