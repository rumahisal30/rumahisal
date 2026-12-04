import { Eye, Footprints, HeartHandshake, KeyRound } from 'lucide-react';

// Semua teks personal ada di sini. Ganti sesuka hati, tanpa sentuh komponen.
export const BRAND = {
  name: 'Isal',
  photo: '/isal.jpg', // taruh foto di public/isal.jpg. Kalau belum ada, tampil monogram.
  badge: 'Bandung Barat & sekitarnya',
  headline: 'Cari rumah,',
  headlineLead: 'tanpa',
  headlineAccent: 'ribet.',
  intro:
    'Halo, aku Isal. Aku temenin kamu dari tanya-tanya sampai kunci rumah di tangan, dan aku cerita apa adanya, bukan cuma bagian bagusnya.',
  promisesTitle: 'Kenapa bisa tanpa ribet?',
  promises: [
    {
      title: 'Jujur apa adanya',
      body: 'Kelebihan dan kekurangan tiap rumah aku ceritakan di awal, supaya nggak ada kejutan di belakang.',
    },
    {
      title: 'Ditemani sampai tuntas',
      // Ganti dengan layanan yang benar-benar kamu berikan untuk setiap klien.
      body: 'Aku temani kamu survei dan bantu urus berkas, dari tanya-tanya awal sampai serah terima.',
    },
    {
      title: 'Bahasa yang gampang',
      body: 'Soal sertifikat, KPR, dan biaya dijelaskan pelan-pelan, tanpa istilah yang bikin pusing.',
    },
  ],
  reasonsTitle: 'Kenapa tanya dan survey bareng Isal?',
  reasonsIntro: 'Karena beli rumah itu keputusan besar, dan kamu berhak ditemenin orang yang jujur.',
  reasons: [
    {
      icon: Eye,
      title: 'Kekurangan rumah, aku bilang duluan',
      body: 'Tiap listing ada Catatan Isal: apa yang bagus, apa yang perlu kamu pikirin. Biar nggak kaget setelah akad.',
    },
    {
      icon: Footprints,
      title: 'Survey ditemenin, bukan ditinggal',
      body: 'Aku ikut keliling dan bantu cek hal yang sering kelewat: kondisi atap, air, sinyal, sampai suasana jam sibuk.',
    },
    {
      icon: HeartHandshake,
      title: 'Nggak ada tekanan buat beli',
      body: 'Boleh tanya dua puluh kali, boleh survey lima rumah, boleh nggak jadi. Keputusan tetap di kamu.',
    },
    {
      icon: KeyRound,
      title: 'Dibantu sampai serah terima',
      body: 'Dari tanya legalitas, hitung KPR, sampai pegang kunci. Kamu nggak jalan sendirian.',
    },
  ],
  steps: [
    { n: '1', title: 'Chat aku dulu', body: 'Cerita budget, area, dan siapa aja yang bakal tinggal di sana.' },
    { n: '2', title: 'Aku kurasi 3 pilihan', body: 'Bukan 100 listing. Cuma yang masuk akal buat kamu.' },
    { n: '3', title: 'Survey bareng', body: 'Kita lihat langsung, aku catat plus minusnya.' },
  ],
  story: {
    title: 'Kenapa aku bantu orang cari rumah',
    // Ganti dengan ceritamu sendiri (kenapa terjun ke properti, wilayah yang kamu kuasai, prinsipmu).
    body: 'Aku Isal, berbasis di Bandung Barat. Aku bantu kamu cari rumah di sini dan sekitarnya dengan satu prinsip: kekurangan rumah aku ceritakan di awal, bukan setelah kamu tanda tangan.',
  },
  cta: {
    title: 'Belum tahu mulai dari mana?',
    body: 'Ngobrol aja dulu. Nggak ada pertanyaan yang terlalu sepele.',
    button: 'Chat Isal sekarang',
  },
};

// Slot jam survey yang ditawarkan ke pengunjung (ubah sesuai jadwal lu)
export const SURVEY_SLOTS = ['09.00', '11.00', '14.00', '16.00'];
export const SURVEY_DAYS = 14;
