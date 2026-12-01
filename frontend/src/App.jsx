import React, { useState, useEffect, useMemo } from 'react';
import { createClient } from '@supabase/supabase-js';
import {
  Clock, DollarSign, Calendar, FileText, Settings, Eye, EyeOff,
  CheckCircle2, XCircle, AlertCircle, Plus, Trash2, Edit3, Printer,
  ShieldCheck, Lock, User, Briefcase, LogOut, Check,
  Building2, Coffee, BadgeCheck, KeyRound, AlertTriangle, Mail, ArrowLeft, PlayCircle
} from 'lucide-react';

// --- DADOS INICIAIS DA CONTA TESTE (SANDBOX EM MEMÓRIA - ZERA AO SAIR) ---
const createDemoState = () => {
  const now = new Date();
  const formatOffsetDate = (daysAgo) => {
    const d = new Date(now);
    d.setDate(now.getDate() - daysAgo);
    return d.toISOString().split('T')[0];
  };

  return {
    user: { id: 'demo-sandbox-user', email: 'teste@meupontoweb.com' },
    profile: {
      name: 'Colaborador Visitante (Demo)',
      email: 'teste@meupontoweb.com',
      cpf: '000.000.000-00',
      baseSalary: 2800.0,
      monthlyHours: 220,
      dailyHoursMinutes: 480, // 08:00
      companyPaysOvertime: true,
      overtimePercent: 50,
      breakMode: 'AUTO',
      autoBreakStart: '12:00',
      autoBreakEnd: '13:00',
      cltTolerance: true,
    },
    records: [
      {
        id: 'demo-1',
        date: formatOffsetDate(3),
        status: 'NORMAL',
        ent1: '08:00',
        sai1: '12:00',
        ent2: '13:00',
        sai2: '17:00',
        overtimeAuthorized: false,
        obs: 'Jornada regular (Demo)',
      },
      {
        id: 'demo-2',
        date: formatOffsetDate(2),
        status: 'NORMAL',
        ent1: '08:00',
        sai1: '12:00',
        ent2: '13:00',
        sai2: '18:30',
        overtimeAuthorized: true,
        obs: 'Fechamento mensal (HE Autorizada)',
      },
      {
        id: 'demo-3',
        date: formatOffsetDate(1),
        status: 'NORMAL',
        ent1: '08:00',
        sai1: '12:00',
        ent2: '13:00',
        sai2: '17:45',
        overtimeAuthorized: false,
        obs: 'Acúmulo para banco de horas',
      },
    ],
  };
};

// --- LOGOTIPO OFICIAL MEU PONTO WEB ---
function BrandLogo({ size = 'md' }) {
  const isLarge = size === 'lg';
  return (
    <div className="flex items-center gap-3 select-none">
      <div
        className={`${
          isLarge ? 'w-12 h-12 rounded-2xl' : 'w-10 h-10 rounded-xl'
        } bg-gradient-to-br from-white/25 to-white/5 p-1.5 border border-white/25 shadow-sm flex items-center justify-center shrink-0`}
      >
        <svg viewBox="0 0 64 64" className="w-full h-full">
          <circle cx="32" cy="32" r="22" fill="none" stroke="#FFFFFF" strokeWidth="5" />
          <polyline
            points="32 19 32 32 41 37"
            fill="none"
            stroke="#FFFFFF"
            strokeWidth="5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="32" cy="32" r="3" fill="#7DD3FC" />
          <circle cx="48" cy="48" r="11" fill="#0F4C81" />
          <circle cx="48" cy="48" r="8.5" fill="#10B981" />
          <polyline
            points="44 48 47 51 52.5 45"
            fill="none"
            stroke="#FFFFFF"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>

      <div>
        <div className="flex items-center gap-2">
          <span
            className={`${
              isLarge ? 'text-2xl' : 'text-lg'
            } font-extrabold tracking-tight text-white leading-none`}
          >
            Meu<span className="text-sky-300">Ponto</span>
          </span>
          <span className="text-[10px] font-bold uppercase tracking-widest bg-emerald-400/20 text-emerald-200 border border-emerald-300/30 px-1.5 py-0.5 rounded">
            Web
          </span>
        </div>
        <span className="block text-[11px] text-blue-200/90 font-medium tracking-wide mt-1">
          Central do Colaborador
        </span>
      </div>
    </div>
  );
}

// --- CONEXÃO COM SUPABASE ---
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;
const supabase = createClient(supabaseUrl, supabaseAnonKey);

// --- UTILITÁRIOS DE TEMPO, COMPETÊNCIA (FECHAMENTO DIA 25) E FORMATAÇÃO ---
const timeToMinutes = (timeStr) => {
  if (!timeStr) return null;
  const clean = String(timeStr).slice(0, 5);
  const [h, m] = clean.split(':').map(Number);
  if (isNaN(h) || isNaN(m)) return null;
  return h * 60 + m;
};

const minutesToTime = (totalMinutes, showSign = false) => {
  if (totalMinutes === null || totalMinutes === undefined || isNaN(totalMinutes)) return '00:00';
  const sign = totalMinutes < 0 ? '-' : showSign && totalMinutes > 0 ? '+' : '';
  const abs = Math.abs(Math.round(totalMinutes));
  const h = Math.floor(abs / 60);
  const m = abs % 60;
  return `${sign}${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
};

const formatCurrency = (value, hidden = false) => {
  if (hidden) return 'R$ ••••••';
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value || 0);
};

const formatCPF = (value) => {
  const digits = String(value || '').replace(/\D/g, '').slice(0, 11);
  return digits
    .replace(/(\d{3})(\d)/, '$1.$2')
    .replace(/(\d{3})(\d)/, '$1.$2')
    .replace(/(\d{3})(\d{1,2})$/, '$1-$2');
};

const maskCPF = (cpf) => {
  const digits = String(cpf || '').replace(/\D/g, '');
  if (digits.length !== 11) return '***.***.***-**';
  return `***.${digits.slice(3, 6)}.${digits.slice(6, 9)}-**`;
};

const getDayOfWeekName = (dateStr) => {
  if (!dateStr) return '';
  const [y, m, d] = dateStr.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  const days = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
  return days[date.getDay()];
};

const formatDateBR = (dateStr) => {
  if (!dateStr) return '';
  const cleanDate = String(dateStr).slice(0, 10);
  const [y, m, d] = cleanDate.split('-');
  return `${d}/${m}/${y}`;
};

// Competência considerando fechamento no dia 25
const getCompetenceForDate = (dateStr) => {
  if (!dateStr) return '';
  const [y, m, d] = String(dateStr).slice(0, 10).split('-').map(Number);
  if (d > 25) {
    const nextMonthDate = new Date(y, m, 1);
    return `${nextMonthDate.getFullYear()}-${String(nextMonthDate.getMonth() + 1).padStart(2, '0')}`;
  }
  return `${y}-${String(m).padStart(2, '0')}`;
};

// Intervalo exato (26 do mês anterior até 25 do mês selecionado)
const getPayrollPeriodRange = (competenceStr) => {
  const [y, m] = competenceStr.split('-').map(Number);
  const prevMonthDate = new Date(y, m - 2, 26);
  const startDate = `${prevMonthDate.getFullYear()}-${String(prevMonthDate.getMonth() + 1).padStart(2, '0')}-26`;
  const endDate = `${y}-${String(m).padStart(2, '0')}-25`;
  return { startDate, endDate };
};

// Sugestão automática de turno (Seg-Qui: 13:00-17:00 | Sex: 12:30-16:30)
const getDefaultShiftForDate = (dateStr) => {
  if (!dateStr) return { ent: '13:00', sai: '17:00' };
  const [y, m, d] = dateStr.split('-').map(Number);
  const dayOfWeek = new Date(y, m - 1, d).getDay();
  if (dayOfWeek === 5) return { ent: '12:30', sai: '16:30' };
  return { ent: '13:00', sai: '17:00' };
};

// Sincronização automática: Carga Horária Mensal -> Jornada Diária Padrão
const getDailyHoursFromMonthly = (monthlyHours) => {
  const map = {
    '220': '08:00',
    '200': '08:00',
    '180': '06:00',
    '150': '06:00',
    '120': '04:00',
    '100': '04:00',
  };
  if (map[String(monthlyHours)]) return map[String(monthlyHours)];
  const mins = Math.round((Number(monthlyHours) / 25) * 60);
  return minutesToTime(mins);
};

// Sincronização automática: Jornada Diária Padrão -> Carga Horária Mensal
const getMonthlyHoursFromDaily = (dailyTimeStr) => {
  const map = {
    '08:00': '220',
    '07:20': '220',
    '06:00': '150',
    '04:00': '100',
  };
  return map[dailyTimeStr] || null;
};

// --- MOTOR DE CÁLCULO DE JORNADA ---
const calculateRecordMetrics = (record, profile) => {
  const dailyTarget = Number(profile.dailyHoursMinutes) || 240;
  const hasBreak = dailyTarget > 240;
  const tolerance = profile.cltTolerance ? 10 : 0;

  if (record.status === 'FOLGA_FERIADO') {
    return {
      workedMinutes: 0, expectedMinutes: 0, rawDiff: 0, balanceMinutes: 0,
      authorizedOvertimeMinutes: 0, bankPositiveMinutes: 0, negativeMinutes: 0,
      effectiveBreakMinutes: 0, isAutoBreakApplied: false,
    };
  }

  if (record.status === 'FALTA_JUSTIFICADA') {
    return {
      workedMinutes: 0, expectedMinutes: dailyTarget, rawDiff: 0, balanceMinutes: 0,
      authorizedOvertimeMinutes: 0, bankPositiveMinutes: 0, negativeMinutes: 0,
      effectiveBreakMinutes: 0, isAutoBreakApplied: false,
    };
  }

  if (record.status === 'FALTA_INJUSTIFICADA') {
    return {
      workedMinutes: 0, expectedMinutes: dailyTarget, rawDiff: -dailyTarget, balanceMinutes: -dailyTarget,
      authorizedOvertimeMinutes: 0, bankPositiveMinutes: 0, negativeMinutes: dailyTarget,
      effectiveBreakMinutes: 0, isAutoBreakApplied: false,
    };
  }

  const e1 = timeToMinutes(record.ent1);
  const s2 = timeToMinutes(record.sai2);
  let worked = 0;
  let effectiveBreakMinutes = 0;
  let isAutoBreakApplied = false;

  if (!hasBreak) {
    if (e1 !== null && s2 !== null && s2 > e1) {
      worked = Math.max(0, s2 - e1);
    }
  } else if (profile.breakMode === 'AUTO') {
    const autoS1 = timeToMinutes(profile.autoBreakStart || '12:00');
    const autoE2 = timeToMinutes(profile.autoBreakEnd || '13:00');
    const autoBreakDuration = autoS1 !== null && autoE2 !== null && autoE2 > autoS1 ? autoE2 - autoS1 : 60;

    if (e1 !== null && s2 !== null && s2 > e1) {
      const totalSpan = s2 - e1;
      effectiveBreakMinutes = totalSpan > autoBreakDuration + 60 ? autoBreakDuration : 0;
      isAutoBreakApplied = effectiveBreakMinutes > 0;
      worked = Math.max(0, totalSpan - effectiveBreakMinutes);
    }
  } else {
    const s1 = timeToMinutes(record.sai1);
    const e2 = timeToMinutes(record.ent2);
    if (e1 !== null && s1 !== null && e2 !== null && s2 !== null) {
      const morning = Math.max(0, s1 - e1);
      const afternoon = Math.max(0, s2 - e2);
      effectiveBreakMinutes = Math.max(0, e2 - s1);
      worked = morning + afternoon;
    } else if (e1 !== null && s2 !== null && s1 === null && e2 === null) {
      worked = Math.max(0, s2 - e1);
    }
  }

  const rawDiff = worked - dailyTarget;
  const balance = Math.abs(rawDiff) <= tolerance ? 0 : rawDiff;
  const positiveMinutes = balance > 0 ? balance : 0;
  const negativeMinutes = balance < 0 ? Math.abs(balance) : 0;

  const isOvertimePaid = Boolean(profile.companyPaysOvertime && record.overtimeAuthorized);
  const authorizedOvertimeMinutes = isOvertimePaid ? positiveMinutes : 0;
  const bankPositiveMinutes = !isOvertimePaid ? positiveMinutes : 0;

  return {
    workedMinutes: worked, expectedMinutes: dailyTarget, rawDiff, balanceMinutes: balance,
    authorizedOvertimeMinutes, bankPositiveMinutes, negativeMinutes,
    effectiveBreakMinutes, isAutoBreakApplied,
  };
};

// --- COMPONENTE PRINCIPAL ---
export default function App() {
  const [session, setSession] = useState(null);
  const [isDemoMode, setIsDemoMode] = useState(false);
  const [profile, setProfile] = useState(null);
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isRecoveryMode, setIsRecoveryMode] = useState(false);
  const [activeTab, setActiveTab] = useState('dashboard');
  const [hideSalary, setHideSalary] = useState(false);

  const todayStr = new Date().toISOString().split('T')[0];
  const [selectedMonth, setSelectedMonth] = useState(() => getCompetenceForDate(todayStr));

  // Estado do formulário diário
  const [formDate, setFormDate] = useState(todayStr);
  const [formStatus, setFormStatus] = useState('NORMAL');
  const [formEnt1, setFormEnt1] = useState(() => getDefaultShiftForDate(todayStr).ent);
  const [formSai1, setFormSai1] = useState('12:00');
  const [formEnt2, setFormEnt2] = useState('13:00');
  const [formSai2, setFormSai2] = useState(() => getDefaultShiftForDate(todayStr).sai);
  const [formOvertimeAuth, setFormOvertimeAuth] = useState(false);
  const [formObs, setFormObs] = useState('');
  const [editingRecordId, setEditingRecordId] = useState(null);
  const [feedbackMsg, setFeedbackMsg] = useState(null);

  const showToast = (msg, type = 'success') => {
    setFeedbackMsg({ msg, type });
    setTimeout(() => setFeedbackMsg(null), 3500);
  };

  // Inicia sessão temporária em memória (sem salvar no Supabase, zera ao sair)
  const handleEnterDemoMode = () => {
    const demo = createDemoState();
    setIsDemoMode(true);
    setSession({ user: demo.user });
    setProfile(demo.profile);
    setRecords(demo.records);
    setFormEnt1('08:00');
    setFormSai2('17:00');
    setSelectedMonth(getCompetenceForDate(todayStr));
    setActiveTab('dashboard');
    showToast('Conta Teste ativada! Os dados desta sessão serão apagados ao sair.');
  };

  // Carregar perfil e pontos reais do Supabase
  const fetchUserData = async (user) => {
    try {
      const { data: contrato, error: errContrato } = await supabase
        .from('perfis_contrato')
        .select('*')
        .eq('user_id', user.id)
        .maybeSingle();

      if (errContrato) throw errContrato;

      if (!contrato) {
        setLoading(false);
        return;
      }

      const dailyMins = Number(contrato.carga_horaria_diaria_minutos);
      setProfile({
        name: contrato.nome_completo,
        email: user.email,
        cpf: formatCPF(contrato.cpf),
        baseSalary: Number(contrato.salario_base),
        monthlyHours: Number(contrato.carga_horaria_mensal),
        dailyHoursMinutes: dailyMins,
        companyPaysOvertime: Boolean(contrato.empresa_paga_hora_extra),
        overtimePercent: Number(contrato.percentual_hora_extra),
        breakMode: contrato.modo_intervalo === 'AUTOMATICO' ? 'AUTO' : 'MANUAL',
        autoBreakStart: String(contrato.almoco_saida_padrao || '12:00:00').slice(0, 5),
        autoBreakEnd: String(contrato.almoco_volta_padrao || '13:00:00').slice(0, 5),
        cltTolerance: Boolean(contrato.tolerancia_clt_ativa),
      });

      if (dailyMins <= 240) {
        const shift = getDefaultShiftForDate(formDate);
        setFormEnt1(shift.ent);
        setFormSai2(shift.sai);
      } else {
        setFormEnt1('08:00');
        setFormSai2('17:00');
      }

      const { data: pontos, error: errPontos } = await supabase
        .from('registros_ponto')
        .select('*')
        .eq('user_id', user.id)
        .order('data_registro', { ascending: true });

      if (errPontos) throw errPontos;

      setRecords(
        (pontos || []).map((r) => ({
          id: r.id,
          date: String(r.data_registro).slice(0, 10),
          status: r.status_dia,
          ent1: r.entrada_1 ? String(r.entrada_1).slice(0, 5) : '',
          sai1: r.saida_1 ? String(r.saida_1).slice(0, 5) : '',
          ent2: r.entrada_2 ? String(r.entrada_2).slice(0, 5) : '',
          sai2: r.saida_2 ? String(r.saida_2).slice(0, 5) : '',
          overtimeAuthorized: Boolean(r.hora_extra_autorizada),
          obs: r.observacao || '',
        }))
      );
    } catch (err) {
      console.error(err);
      showToast('Erro ao carregar dados do Supabase.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session: currentSession } }) => {
      setSession(currentSession);
      if (currentSession?.user) {
        fetchUserData(currentSession.user);
      } else {
        setLoading(false);
      }
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, newSession) => {
      if (event === 'PASSWORD_RECOVERY') {
        setIsRecoveryMode(true);
        setSession(newSession);
        setLoading(false);
        return;
      }

      if (newSession?.user) {
        setIsDemoMode(false);
        setSession(newSession);
        fetchUserData(newSession.user);
      } else {
        setSession(null);
        setProfile(null);
        setRecords([]);
        setLoading(false);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  // Cálculos da competência (26 do mês anterior até 25 do mês selecionado)
  const monthSummary = useMemo(() => {
    if (!profile) return null;

    const { startDate, endDate } = getPayrollPeriodRange(selectedMonth);

    const monthRecords = records
      .filter((r) => r.date >= startDate && r.date <= endDate)
      .sort((a, b) => a.date.localeCompare(b.date));

    let totalWorked = 0;
    let totalExpected = 0;
    let totalBalance = 0;
    let totalAuthorizedOvertime = 0;
    let totalBankPositive = 0;
    let totalNegative = 0;
    let unjustifiedAbsences = 0;
    let justifiedAbsences = 0;

    const enrichedRecords = monthRecords.map((rec) => {
      const metrics = calculateRecordMetrics(rec, profile);
      totalWorked += metrics.workedMinutes;
      totalExpected += metrics.expectedMinutes;
      totalBalance += metrics.balanceMinutes;
      totalAuthorizedOvertime += metrics.authorizedOvertimeMinutes;
      totalBankPositive += metrics.bankPositiveMinutes;
      totalNegative += metrics.negativeMinutes;

      if (rec.status === 'FALTA_INJUSTIFICADA') unjustifiedAbsences += 1;
      if (rec.status === 'FALTA_JUSTIFICADA') justifiedAbsences += 1;

      return { ...rec, metrics };
    });

    const hourlyRate = profile.baseSalary / (profile.monthlyHours || 100);
    const overtimeMultiplier = 1 + (profile.overtimePercent || 50) / 100;

    const overtimeEarnings = (totalAuthorizedOvertime / 60) * hourlyRate * overtimeMultiplier;
    const absenceAndDelayDeductions = (totalNegative / 60) * hourlyRate;
    const estimatedNetSalary = Math.max(0, profile.baseSalary + overtimeEarnings - absenceAndDelayDeductions);

    // Progresso da meta mensal de horas trabalhadas
    const monthlyTargetMinutes = (Number(profile.monthlyHours) || 100) * 60;
    const remainingMonthlyMinutes = Math.max(0, monthlyTargetMinutes - totalWorked);
    const progressPercent = Math.min(100, Math.round((totalWorked / monthlyTargetMinutes) * 100));

    return {
      startDate,
      endDate,
      records: enrichedRecords,
      totalWorked, totalExpected, totalBalance,
      totalAuthorizedOvertime, totalBankPositive, totalNegative,
      unjustifiedAbsences, justifiedAbsences,
      hourlyRate, overtimeEarnings, absenceAndDelayDeductions, estimatedNetSalary,
      monthlyTargetMinutes, remainingMonthlyMinutes, progressPercent,
    };
  }, [records, profile, selectedMonth]);

  // Pré-visualização do lançamento atual
  const currentEntryPreview = useMemo(() => {
    if (!profile) return null;
    const hasBreak = Number(profile.dailyHoursMinutes) > 240;
    const tempRec = {
      status: formStatus,
      ent1: formEnt1,
      sai1: !hasBreak ? '' : profile.breakMode === 'AUTO' ? profile.autoBreakStart : formSai1,
      ent2: !hasBreak ? '' : profile.breakMode === 'AUTO' ? profile.autoBreakEnd : formEnt2,
      sai2: formSai2,
      overtimeAuthorized: formOvertimeAuth,
    };
    return calculateRecordMetrics(tempRec, profile);
  }, [profile, formStatus, formEnt1, formSai1, formEnt2, formSai2, formOvertimeAuth]);

  const handleSaveRecord = async (e) => {
    e.preventDefault();
    if (!formDate || !session?.user) return;

    const hasBreak = Number(profile.dailyHoursMinutes) > 240;
    const isAuto = hasBreak && profile.breakMode === 'AUTO';

    // Se estiver na Conta Teste, salva apenas na memória da sessão (apagado ao sair)
    if (isDemoMode) {
      const newRec = {
        id: editingRecordId || `demo-${Date.now()}`,
        date: formDate,
        status: formStatus,
        ent1: formStatus === 'NORMAL' ? formEnt1 : '',
        sai1: formStatus === 'NORMAL' && hasBreak ? (isAuto ? profile.autoBreakStart : formSai1) : '',
        ent2: formStatus === 'NORMAL' && hasBreak ? (isAuto ? profile.autoBreakEnd : formEnt2) : '',
        sai2: formStatus === 'NORMAL' ? formSai2 : '',
        overtimeAuthorized: formStatus === 'NORMAL' ? formOvertimeAuth : false,
        obs: formObs,
      };

      setRecords((prev) => {
        const filtered = prev.filter((r) => r.id !== editingRecordId && r.date !== formDate);
        return [...filtered, newRec].sort((a, b) => a.date.localeCompare(b.date));
      });

      setSelectedMonth(getCompetenceForDate(formDate));
      setEditingRecordId(null);
      setFormObs('');
      setFormOvertimeAuth(false);
      showToast('Ponto simulado salvo (será apagado ao sair da Conta Teste).');
      return;
    }

    const payload = {
      user_id: session.user.id,
      data_registro: formDate,
      status_dia: formStatus,
      entrada_1: formStatus === 'NORMAL' ? formEnt1 : null,
      saida_1: formStatus === 'NORMAL' && hasBreak ? (isAuto ? profile.autoBreakStart : formSai1) : null,
      entrada_2: formStatus === 'NORMAL' && hasBreak ? (isAuto ? profile.autoBreakEnd : formEnt2) : null,
      saida_2: formStatus === 'NORMAL' ? formSai2 : null,
      hora_extra_autorizada: formStatus === 'NORMAL' ? formOvertimeAuth : false,
      observacao: formObs,
    };

    try {
      const { error } = await supabase
        .from('registros_ponto')
        .upsert(payload, { onConflict: 'user_id,data_registro' });

      if (error) throw error;

      await fetchUserData(session.user);
      setSelectedMonth(getCompetenceForDate(formDate));
      setEditingRecordId(null);
      setFormObs('');
      setFormOvertimeAuth(false);
      showToast('Registro salvo na nuvem!');
    } catch (err) {
      showToast('Erro ao salvar registro no Supabase.', 'error');
    }
  };

  const handleEditRecord = (rec) => {
    setEditingRecordId(rec.id);
    setFormDate(rec.date);
    setFormStatus(rec.status);
    setFormEnt1(rec.ent1 || getDefaultShiftForDate(rec.date).ent);
    setFormSai1(rec.sai1 || profile.autoBreakStart || '12:00');
    setFormEnt2(rec.ent2 || profile.autoBreakEnd || '13:00');
    setFormSai2(rec.sai2 || getDefaultShiftForDate(rec.date).sai);
    setFormOvertimeAuth(Boolean(rec.overtimeAuthorized));
    setFormObs(rec.obs || '');
    setActiveTab('dashboard');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDeleteRecord = async (id) => {
    if (isDemoMode) {
      setRecords((prev) => prev.filter((r) => r.id !== id));
      showToast('Registro removido da sessão de teste.');
      return;
    }

    try {
      const { error } = await supabase
        .from('registros_ponto')
        .delete()
        .eq('id', id);

      if (error) throw error;
      await fetchUserData(session.user);
      showToast('Registro excluído.');
    } catch (err) {
      showToast('Erro ao excluir registro.', 'error');
    }
  };

  const handleLogout = async () => {
    if (isDemoMode) {
      setIsDemoMode(false);
      setSession(null);
      setProfile(null);
      setRecords([]);
      setEditingRecordId(null);
      setActiveTab('dashboard');
      return;
    }
    await supabase.auth.signOut();
  };

  const handleDeleteAccount = async () => {
    try {
      const { error } = await supabase.rpc('excluir_minha_conta');
      if (error) throw error;

      await supabase.auth.signOut();
      setSession(null);
      setProfile(null);
      setRecords([]);
      setActiveTab('dashboard');
    } catch (err) {
      console.error(err);
      showToast('Erro ao excluir conta. Verifique se a função RPC foi criada no Supabase.', 'error');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F4F6F9] flex items-center justify-center text-[#0F4C81] font-semibold">
        Conectando ao Supabase...
      </div>
    );
  }

  if (isRecoveryMode) {
    return (
      <ResetPasswordScreen
        onSuccess={() => {
          setIsRecoveryMode(false);
          if (session?.user) {
            setLoading(true);
            fetchUserData(session.user);
          }
          showToast('Senha atualizada com sucesso!');
        }}
      />
    );
  }

  if (!session || !profile) {
    return (
      <AuthScreen
        onEnterDemo={handleEnterDemoMode}
        onAuthSuccess={async (user, customMsg) => {
          setLoading(true);
          await fetchUserData(user);
          showToast(customMsg || 'Acesso realizado com sucesso!');
        }}
      />
    );
  }

  const hasBreak = Number(profile.dailyHoursMinutes) > 240;

  return (
    <div className="min-h-screen bg-[#F4F6F9] text-slate-800 font-sans">
      {feedbackMsg && (
        <div
          className={`fixed bottom-5 right-5 z-50 flex items-center gap-2 px-4 py-3 rounded-lg shadow-lg text-white text-sm font-medium no-print ${
            feedbackMsg.type === 'error' ? 'bg-red-600' : 'bg-emerald-600'
          }`}
        >
          <CheckCircle2 className="w-4 h-4" />
          {feedbackMsg.msg}
        </div>
      )}

      {/* BANNER AVISO DO MODO CONTA TESTE */}
      {isDemoMode && (
        <div className="bg-amber-500 text-slate-950 text-xs font-semibold px-4 py-2 text-center no-print flex flex-wrap items-center justify-center gap-2">
          <span>
            Modo <strong>Conta Teste</strong> ativo — os pontos lançados aqui são temporários e serão apagados assim que você sair.
          </span>
          <button
            onClick={handleLogout}
            className="underline font-bold hover:text-black cursor-pointer"
          >
            Sair e limpar agora
          </button>
        </div>
      )}

      {/* CABEÇALHO CORPORATIVO */}
      <header className="bg-[#0F4C81] text-white shadow-md no-print">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <BrandLogo size="md" />

          <div className="flex items-center gap-3 sm:gap-5">
            <button
              onClick={() => setHideSalary(!hideSalary)}
              className="flex items-center gap-1.5 bg-white/10 hover:bg-white/20 text-xs sm:text-sm px-3 py-1.5 rounded-md transition border border-white/15 cursor-pointer"
            >
              {hideSalary ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
              <span className="hidden sm:inline">{hideSalary ? 'Mostrar Valores' : 'Modo Privacidade'}</span>
            </button>

            <div className="hidden md:flex items-center gap-2.5 border-l border-blue-400/30 pl-4">
              <div className="w-8 h-8 rounded-full bg-blue-500/40 flex items-center justify-center font-bold text-sm border border-blue-300/30">
                {profile.name.charAt(0).toUpperCase()}
              </div>
              <div className="text-xs leading-tight">
                <p className="font-semibold text-white">{profile.name}</p>
                <p className="text-blue-200 font-mono">{maskCPF(profile.cpf)}</p>
              </div>
            </div>

            <button
              onClick={handleLogout}
              className="p-2 text-blue-200 hover:text-white hover:bg-white/10 rounded-lg transition cursor-pointer"
              title="Sair da conta"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* ABAS DE NAVEGAÇÃO */}
        <div className="bg-[#0B3A63] border-t border-white/10">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex gap-1 overflow-x-auto">
            {[
              { id: 'dashboard', label: 'Visão Geral (Resumo)', icon: Briefcase },
              { id: 'espelho', label: 'Espelho de Ponto (Folha)', icon: FileText },
              { id: 'config', label: 'Configurações & Contrato', icon: Settings },
            ].map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center gap-2 px-4 py-3 text-sm font-medium border-b-2 transition whitespace-nowrap cursor-pointer ${
                    isActive
                      ? 'border-white text-white bg-white/5'
                      : 'border-transparent text-blue-200 hover:text-white hover:bg-white/5'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>
      </header>

      {/* CONTEÚDO PRINCIPAL */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 bg-white p-4 rounded-xl border border-slate-200 shadow-xs no-print">
          <div>
            <h2 className="text-lg font-bold text-slate-800">Olá, {profile.name.split(' ')[0]}!</h2>
            <p className="text-xs text-slate-500 flex flex-wrap items-center gap-x-2 gap-y-1 mt-0.5">
              <span>
                Jornada: <strong>{minutesToTime(profile.dailyHoursMinutes)}/dia</strong> ({profile.monthlyHours}h/mês)
              </span>
              <span>•</span>
              <span>
                Intervalo:{' '}
                <strong>
                  {!hasBreak
                    ? 'Jornada Corrida (Sem Intervalo)'
                    : profile.breakMode === 'AUTO'
                    ? `Automático (${profile.autoBreakStart} às ${profile.autoBreakEnd})`
                    : '4 Batidas Manuais'}
                </strong>
              </span>
              <span>•</span>
              <span>
                Fechamento: <strong>Todo dia 25</strong>
              </span>
            </p>
          </div>

          <div className="flex flex-col sm:items-end gap-1">
            <div className="flex items-center gap-2">
              <label className="text-xs font-semibold text-slate-500 uppercase">Competência:</label>
              <input
                type="month"
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(e.target.value)}
                className="border border-slate-300 rounded-lg px-3 py-1.5 text-sm font-medium text-slate-700 bg-slate-50 focus:outline-none focus:border-[#0F4C81]"
              />
            </div>
            {monthSummary && (
              <span className="text-[11px] text-slate-500 font-medium">
                Período: <strong>{formatDateBR(monthSummary.startDate)}</strong> a{' '}
                <strong>{formatDateBR(monthSummary.endDate)}</strong>
              </span>
            )}
          </div>
        </div>

        {/* ABA 1: DASHBOARD */}
        {activeTab === 'dashboard' && monthSummary && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
              {/* CARD 1: PREVISÃO A RECEBER */}
              <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs relative overflow-hidden">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Previsão a Receber
                  </span>
                  <div className="p-2 bg-blue-50 text-[#0F4C81] rounded-lg">
                    <DollarSign className="w-4 h-4" />
                  </div>
                </div>
                <div className="text-2xl font-bold text-slate-900">
                  {formatCurrency(monthSummary.estimatedNetSalary, hideSalary)}
                </div>
                <div className="mt-2 text-xs text-slate-500 flex flex-col gap-0.5">
                  <span>Base: {formatCurrency(profile.baseSalary, hideSalary)}</span>
                  <div className="flex items-center gap-2">
                    {monthSummary.overtimeEarnings > 0 && (
                      <span className="text-emerald-600 font-medium">
                        +{formatCurrency(monthSummary.overtimeEarnings, hideSalary)} (HE Autoriz.)
                      </span>
                    )}
                    {monthSummary.absenceAndDelayDeductions > 0 && (
                      <span className="text-red-600 font-medium">
                        -{formatCurrency(monthSummary.absenceAndDelayDeductions, hideSalary)}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* CARD 2: HORAS TRABALHADAS + BARRA DE PROGRESSO */}
              <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Horas Trabalhadas
                    </span>
                    <div className="p-2 bg-sky-50 text-[#0F4C81] rounded-lg">
                      <CheckCircle2 className="w-4 h-4" />
                    </div>
                  </div>
                  <div className="flex items-baseline gap-1.5">
                    <span className="text-2xl font-bold font-mono text-slate-900">
                      {minutesToTime(monthSummary.totalWorked)}h
                    </span>
                    <span className="text-xs text-slate-400 font-mono">
                      / {profile.monthlyHours}h
                    </span>
                  </div>
                </div>

                <div className="mt-3 space-y-1.5">
                  <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${
                        monthSummary.progressPercent >= 100 ? 'bg-emerald-500' : 'bg-[#0F4C81]'
                      }`}
                      style={{ width: `${monthSummary.progressPercent}%` }}
                    />
                  </div>
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-semibold text-[#0F4C81]">
                      {monthSummary.progressPercent}% concluído
                    </span>
                    <span className="text-slate-500 font-medium">
                      {monthSummary.remainingMonthlyMinutes > 0
                        ? `Faltam ${minutesToTime(monthSummary.remainingMonthlyMinutes)}h`
                        : 'Meta atingida!'}
                    </span>
                  </div>
                </div>
              </div>

              {/* CARD 3: SALDO DE HORAS */}
              <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Saldo de Horas (Período)
                  </span>
                  <div
                    className={`p-2 rounded-lg ${
                      monthSummary.totalBalance >= 0 ? 'bg-emerald-50 text-emerald-600' : 'bg-red-50 text-red-600'
                    }`}
                  >
                    <Clock className="w-4 h-4" />
                  </div>
                </div>
                <div
                  className={`text-2xl font-bold font-mono ${
                    monthSummary.totalBalance > 0
                      ? 'text-emerald-600'
                      : monthSummary.totalBalance < 0
                      ? 'text-red-600'
                      : 'text-slate-800'
                  }`}
                >
                  {minutesToTime(monthSummary.totalBalance, true)}h
                </div>
                <div className="mt-2 text-xs text-slate-500 space-y-0.5">
                  <p>
                    {monthSummary.totalBalance >= 0
                      ? 'Saldo positivo acumulado no ciclo'
                      : 'Horas negativas sujeitas a desconto'}
                  </p>
                  {monthSummary.totalBankPositive > 0 && (
                    <p className="text-blue-700 font-medium">
                      Banco (não remunerado): +{minutesToTime(monthSummary.totalBankPositive)}h
                    </p>
                  )}
                </div>
              </div>

              {/* CARD 4: FALTAS INJUSTIFICADAS */}
              <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Faltas Injustificadas
                  </span>
                  <div className="p-2 bg-red-50 text-red-600 rounded-lg">
                    <XCircle className="w-4 h-4" />
                  </div>
                </div>
                <div className="text-2xl font-bold text-slate-900">
                  {monthSummary.unjustifiedAbsences}{' '}
                  <span className="text-sm font-normal text-slate-500">
                    {monthSummary.unjustifiedAbsences === 1 ? 'dia' : 'dias'}
                  </span>
                </div>
                <p className="mt-2 text-xs text-red-600 font-medium">
                  {monthSummary.unjustifiedAbsences > 0
                    ? `Desconto aplicado no cálculo salarial`
                    : 'Nenhuma falta injustificada'}
                </p>
              </div>

              {/* CARD 5: FALTAS JUSTIFICADAS */}
              <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Faltas Justificadas
                  </span>
                  <div className="p-2 bg-amber-50 text-amber-600 rounded-lg">
                    <ShieldCheck className="w-4 h-4" />
                  </div>
                </div>
                <div className="text-2xl font-bold text-slate-900">
                  {monthSummary.justifiedAbsences}{' '}
                  <span className="text-sm font-normal text-slate-500">
                    {monthSummary.justifiedAbsences === 1 ? 'dia' : 'dias'}
                  </span>
                </div>
                <p className="mt-2 text-xs text-slate-500">Atestados / Abonos sem desconto</p>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
                <div className="bg-slate-50 px-6 py-4 border-b border-slate-200 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Plus className="w-5 h-5 text-[#0F4C81]" />
                    <h3 className="font-bold text-slate-800">
                      {editingRecordId ? 'Editar Registro de Ponto' : 'Lançar Comprovante de Ponto'}
                    </h3>
                  </div>
                  {editingRecordId && (
                    <button
                      onClick={() => {
                        setEditingRecordId(null);
                        setFormObs('');
                        setFormOvertimeAuth(false);
                      }}
                      className="text-xs text-red-600 hover:underline font-medium cursor-pointer"
                    >
                      Cancelar Edição
                    </button>
                  )}
                </div>

                <form onSubmit={handleSaveRecord} className="p-6 space-y-5">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 uppercase mb-1.5">
                        Data do Comprovante
                      </label>
                      <input
                        type="date"
                        required
                        value={formDate}
                        onChange={(e) => {
                          const newDate = e.target.value;
                          setFormDate(newDate);
                          if (!editingRecordId && !hasBreak) {
                            const shift = getDefaultShiftForDate(newDate);
                            setFormEnt1(shift.ent);
                            setFormSai2(shift.sai);
                          }
                        }}
                        className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[#0F4C81]"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-600 uppercase mb-1.5">
                        Ocorrência / Tipo do Dia
                      </label>
                      <select
                        value={formStatus}
                        onChange={(e) => setFormStatus(e.target.value)}
                        className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white focus:outline-none focus:border-[#0F4C81]"
                      >
                        <option value="NORMAL">Dia Normal de Trabalho</option>
                        <option value="FALTA_INJUSTIFICADA">Falta Injustificada (Desconta Salário)</option>
                        <option value="FALTA_JUSTIFICADA">Falta Justificada / Atestado (Abonado)</option>
                        <option value="FOLGA_FERIADO">Folga / Feriado / DSR</option>
                      </select>
                    </div>
                  </div>

                  {formStatus === 'NORMAL' && (
                    <div className="space-y-4">
                      <div className="bg-slate-50 p-4 rounded-xl border border-slate-200/80">
                        <div className="flex items-center justify-between mb-3">
                          <span className="text-xs font-bold uppercase text-slate-600">
                            Marcações do Relógio de Ponto
                          </span>
                          {!hasBreak ? (
                            <span className="text-xs bg-blue-100 text-[#0F4C81] px-2.5 py-0.5 rounded-full font-medium">
                              Turno {getDayOfWeekName(formDate) === 'Sex' ? 'Sexta (12:30–16:30)' : 'Seg-Qui (13:00–17:00)'}
                            </span>
                          ) : (
                            profile.breakMode === 'AUTO' && (
                              <span className="text-xs bg-blue-100 text-[#0F4C81] px-2.5 py-0.5 rounded-full font-medium flex items-center gap-1">
                                <Coffee className="w-3 h-3" />
                                Almoço pré-assinalado ({profile.autoBreakStart} às {profile.autoBreakEnd})
                              </span>
                            )
                          )}
                        </div>

                        {!hasBreak ? (
                          <div className="grid grid-cols-2 gap-4">
                            <div>
                              <label className="block text-xs font-medium text-slate-600 mb-1">Entrada</label>
                              <input
                                type="time"
                                required
                                value={formEnt1}
                                onChange={(e) => setFormEnt1(e.target.value)}
                                className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm font-mono bg-white focus:border-[#0F4C81] focus:outline-none"
                              />
                            </div>
                            <div>
                              <label className="block text-xs font-medium text-slate-600 mb-1">Saída</label>
                              <input
                                type="time"
                                required
                                value={formSai2}
                                onChange={(e) => setFormSai2(e.target.value)}
                                className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm font-mono bg-white focus:border-[#0F4C81] focus:outline-none"
                              />
                            </div>
                          </div>
                        ) : (
                          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                            <div>
                              <label className="block text-xs font-medium text-slate-600 mb-1">1ª Entrada</label>
                              <input
                                type="time"
                                required
                                value={formEnt1}
                                onChange={(e) => setFormEnt1(e.target.value)}
                                className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm font-mono bg-white focus:border-[#0F4C81] focus:outline-none"
                              />
                            </div>

                            <div>
                              <label className="block text-xs font-medium text-slate-600 mb-1">
                                Saída Almoço {profile.breakMode === 'AUTO' && '(Auto)'}
                              </label>
                              <input
                                type="time"
                                required={profile.breakMode === 'MANUAL'}
                                disabled={profile.breakMode === 'AUTO'}
                                value={profile.breakMode === 'AUTO' ? profile.autoBreakStart : formSai1}
                                onChange={(e) => setFormSai1(e.target.value)}
                                className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm font-mono bg-white disabled:bg-slate-200/70 disabled:text-slate-500 focus:border-[#0F4C81] focus:outline-none"
                              />
                            </div>

                            <div>
                              <label className="block text-xs font-medium text-slate-600 mb-1">
                                Volta Almoço {profile.breakMode === 'AUTO' && '(Auto)'}
                              </label>
                              <input
                                type="time"
                                required={profile.breakMode === 'MANUAL'}
                                disabled={profile.breakMode === 'AUTO'}
                                value={profile.breakMode === 'AUTO' ? profile.autoBreakEnd : formEnt2}
                                onChange={(e) => setFormEnt2(e.target.value)}
                                className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm font-mono bg-white disabled:bg-slate-200/70 disabled:text-slate-500 focus:border-[#0F4C81] focus:outline-none"
                              />
                            </div>

                            <div>
                              <label className="block text-xs font-medium text-slate-600 mb-1">2ª Saída</label>
                              <input
                                type="time"
                                required
                                value={formSai2}
                                onChange={(e) => setFormSai2(e.target.value)}
                                className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm font-mono bg-white focus:border-[#0F4C81] focus:outline-none"
                              />
                            </div>
                          </div>
                        )}
                      </div>

                      {profile.companyPaysOvertime ? (
                        <label className="flex items-start gap-3 p-3.5 rounded-xl border border-blue-200 bg-blue-50/60 cursor-pointer hover:bg-blue-50 transition">
                          <input
                            type="checkbox"
                            checked={formOvertimeAuth}
                            onChange={(e) => setFormOvertimeAuth(e.target.checked)}
                            className="mt-0.5 w-4 h-4 accent-[#0F4C81]"
                          />
                          <div className="text-xs">
                            <span className="font-bold text-slate-800 flex items-center gap-1.5">
                              <BadgeCheck className="w-4 h-4 text-[#0F4C81]" />
                              Hora extra autorizada pela empresa neste dia
                            </span>
                            <p className="text-slate-600 mt-0.5">
                              Se houver saldo positivo acima da tolerância, o valor (+{profile.overtimePercent}%) será
                              somado à sua previsão salarial. Se desmarcado, vai apenas para o Banco de Horas.
                            </p>
                          </div>
                        </label>
                      ) : (
                        <div className="p-3 rounded-xl border border-slate-200 bg-slate-50 text-xs text-slate-500 flex items-center gap-2">
                          <AlertCircle className="w-4 h-4 text-slate-400 shrink-0" />
                          <span>
                            Seu contrato está configurado para <strong>não pagar hora extra em dinheiro</strong>. Horas
                            a mais ficarão registradas no Banco de Horas.
                          </span>
                        </div>
                      )}
                    </div>
                  )}

                  {currentEntryPreview && (
                    <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 bg-blue-50/70 border border-blue-100 rounded-lg text-xs">
                      <span className="text-slate-600">
                        Prévia do dia: <strong>{minutesToTime(currentEntryPreview.workedMinutes)}h</strong> trabalhadas
                      </span>
                      <div className="flex items-center gap-3">
                        <span
                          className={`font-mono font-bold ${
                            currentEntryPreview.balanceMinutes > 0
                              ? 'text-emerald-700'
                              : currentEntryPreview.balanceMinutes < 0
                              ? 'text-red-600'
                              : 'text-slate-600'
                          }`}
                        >
                          Saldo: {minutesToTime(currentEntryPreview.balanceMinutes, true)}h
                        </span>
                        {currentEntryPreview.balanceMinutes > 0 && (
                          <span
                            className={`px-2 py-0.5 rounded font-semibold ${
                              currentEntryPreview.authorizedOvertimeMinutes > 0
                                ? 'bg-emerald-100 text-emerald-800'
                                : 'bg-slate-200 text-slate-700'
                            }`}
                          >
                            {currentEntryPreview.authorizedOvertimeMinutes > 0
                              ? 'Soma no Salário'
                              : 'Vai p/ Banco de Horas'}
                          </span>
                        )}
                      </div>
                    </div>
                  )}

                  <div>
                    <label className="block text-xs font-semibold text-slate-600 uppercase mb-1.5">
                      Observação / Justificativa (Opcional)
                    </label>
                    <input
                      type="text"
                      placeholder="Ex: Hora extra autorizada pelo gestor, Atestado médico..."
                      value={formObs}
                      onChange={(e) => setFormObs(e.target.value)}
                      className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[#0F4C81]"
                    />
                  </div>

                  <div className="flex justify-end">
                    <button
                      type="submit"
                      className="bg-[#0F4C81] hover:bg-[#0B3A63] text-white font-semibold px-6 py-2.5 rounded-lg text-sm transition flex items-center gap-2 shadow-xs cursor-pointer"
                    >
                      <Check className="w-4 h-4" />
                      {editingRecordId ? 'Atualizar Registro' : 'Salvar'}
                    </button>
                  </div>
                </form>
              </div>

              {/* ÚLTIMOS LANÇAMENTOS DO PERÍODO */}
              <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden flex flex-col">
                <div className="bg-slate-50 px-5 py-4 border-b border-slate-200 flex items-center justify-between">
                  <div>
                    <h3 className="font-bold text-slate-800 text-sm">Pontos do Período</h3>
                    <span className="text-[11px] text-slate-500">
                      {formatDateBR(monthSummary.startDate)} até {formatDateBR(monthSummary.endDate)}
                    </span>
                  </div>
                  <button
                    onClick={() => setActiveTab('espelho')}
                    className="text-xs text-[#0F4C81] font-semibold hover:underline cursor-pointer"
                  >
                    Ver Folha Completa →
                  </button>
                </div>

                <div className="p-4 flex-1 overflow-y-auto max-h-[460px] space-y-2.5">
                  {monthSummary.records.length === 0 ? (
                    <div className="text-center py-10 text-slate-400 text-sm">
                      <Calendar className="w-8 h-8 mx-auto mb-2 opacity-50" />
                      Nenhum registro entre {formatDateBR(monthSummary.startDate)} e {formatDateBR(monthSummary.endDate)}.
                    </div>
                  ) : (
                    [...monthSummary.records].reverse().map((rec) => (
                      <div
                        key={rec.id}
                        className="p-3 rounded-lg border border-slate-100 bg-slate-50/70 hover:bg-slate-50 flex items-center justify-between gap-2"
                      >
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-xs text-slate-800">{formatDateBR(rec.date)}</span>
                            <span className="text-[11px] text-slate-400 uppercase">
                              ({getDayOfWeekName(rec.date)})
                            </span>
                            {rec.status !== 'NORMAL' && (
                              <span
                                className={`text-[10px] px-1.5 py-0.5 rounded font-semibold ${
                                  rec.status === 'FALTA_INJUSTIFICADA'
                                    ? 'bg-red-100 text-red-700'
                                    : rec.status === 'FALTA_JUSTIFICADA'
                                    ? 'bg-amber-100 text-amber-700'
                                    : 'bg-blue-100 text-blue-700'
                                }`}
                              >
                                {rec.status === 'FALTA_INJUSTIFICADA'
                                  ? 'Falta'
                                  : rec.status === 'FALTA_JUSTIFICADA'
                                  ? 'Atestado'
                                  : 'Folga'}
                              </span>
                            )}
                          </div>
                          {rec.status === 'NORMAL' ? (
                            <p className="text-xs font-mono text-slate-500 mt-1">
                              {rec.sai1 || rec.ent2
                                ? `${rec.ent1} - ${rec.sai1 || '--:--'} | ${rec.ent2 || '--:--'} - ${rec.sai2}`
                                : `${rec.ent1} às ${rec.sai2}`}
                            </p>
                          ) : (
                            <p className="text-xs text-slate-500 mt-1">{rec.obs || 'Sem observação'}</p>
                          )}
                        </div>

                        <div className="text-right">
                          <span
                            className={`text-xs font-mono font-bold block ${
                              rec.metrics.balanceMinutes > 0
                                ? 'text-emerald-600'
                                : rec.metrics.balanceMinutes < 0
                                ? 'text-red-600'
                                : 'text-slate-500'
                            }`}
                          >
                            {minutesToTime(rec.metrics.balanceMinutes, true)}
                          </span>
                          <div className="flex items-center justify-end gap-1.5 mt-1">
                            <button
                              onClick={() => handleEditRecord(rec)}
                              className="text-slate-400 hover:text-[#0F4C81] p-1 cursor-pointer"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => handleDeleteRecord(rec.id)}
                              className="text-slate-400 hover:text-red-600 p-1 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ABA 2: ESPELHO DE PONTO */}
        {activeTab === 'espelho' && monthSummary && (
          <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
            <div className="p-6 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-50/60">
              <div>
                <div className="flex items-center gap-2">
                  <Building2 className="w-5 h-5 text-[#0F4C81]" />
                  <h2 className="text-lg font-bold text-slate-900 uppercase tracking-tight">
                    Espelho de Ponto (Fechamento Dia 25)
                  </h2>
                </div>
                <p className="text-xs text-slate-500 mt-1">
                  Colaborador: <strong>{profile.name}</strong> • CPF: <strong>{maskCPF(profile.cpf)}</strong> •
                  Competência: <strong>{selectedMonth}</strong> ({formatDateBR(monthSummary.startDate)} a{' '}
                  {formatDateBR(monthSummary.endDate)})
                </p>
              </div>

              <button
                onClick={() => window.print()}
                className="no-print bg-[#0F4C81] hover:bg-[#0B3A63] text-white text-xs font-semibold px-4 py-2.5 rounded-lg flex items-center gap-2 self-start sm:self-auto cursor-pointer"
              >
                <Printer className="w-4 h-4" />
                Imprimir / Salvar PDF
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[#0F4C81] text-white uppercase text-[11px] tracking-wider">
                    <th className="py-3 px-4 font-semibold">Data</th>
                    <th className="py-3 px-2 font-semibold">Dia</th>
                    <th className="py-3 px-3 font-semibold text-center">Ent. 1</th>
                    {hasBreak && <th className="py-3 px-3 font-semibold text-center">Saí. 1</th>}
                    {hasBreak && <th className="py-3 px-3 font-semibold text-center">Ent. 2</th>}
                    <th className="py-3 px-3 font-semibold text-center">{hasBreak ? 'Saí. 2' : 'Saída'}</th>
                    <th className="py-3 px-3 font-semibold text-center">Trabalhadas</th>
                    <th className="py-3 px-3 font-semibold text-center">Saldo Dia</th>
                    <th className="py-3 px-4 font-semibold">Ocorrência / Observação</th>
                    <th className="py-3 px-3 font-semibold text-right no-print">Ações</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {monthSummary.records.length === 0 ? (
                    <tr>
                      <td colSpan={hasBreak ? '10' : '8'} className="py-12 text-center text-slate-400">
                        Nenhum registro encontrado no período de {formatDateBR(monthSummary.startDate)} a{' '}
                        {formatDateBR(monthSummary.endDate)}.
                      </td>
                    </tr>
                  ) : (
                    monthSummary.records.map((rec) => {
                      const isAuto = hasBreak && profile.breakMode === 'AUTO';
                      return (
                        <tr key={rec.id} className="hover:bg-blue-50/30 transition">
                          <td className="py-2.5 px-4 font-mono font-semibold text-slate-800">
                            {formatDateBR(rec.date)}
                          </td>
                          <td className="py-2.5 px-2 text-slate-500 uppercase">{getDayOfWeekName(rec.date)}</td>
                          <td className="py-2.5 px-3 text-center font-mono">
                            {rec.status === 'NORMAL' ? rec.ent1 : '--:--'}
                          </td>
                          {hasBreak && (
                            <td className="py-2.5 px-3 text-center font-mono text-slate-500">
                              {rec.status === 'NORMAL' ? rec.sai1 || (isAuto ? profile.autoBreakStart : '--:--') : '--:--'}
                            </td>
                          )}
                          {hasBreak && (
                            <td className="py-2.5 px-3 text-center font-mono text-slate-500">
                              {rec.status === 'NORMAL' ? rec.ent2 || (isAuto ? profile.autoBreakEnd : '--:--') : '--:--'}
                            </td>
                          )}
                          <td className="py-2.5 px-3 text-center font-mono">
                            {rec.status === 'NORMAL' ? rec.sai2 : '--:--'}
                          </td>
                          <td className="py-2.5 px-3 text-center font-mono font-semibold text-slate-700">
                            {minutesToTime(rec.metrics.workedMinutes)}
                          </td>
                          <td
                            className={`py-2.5 px-3 text-center font-mono font-bold ${
                              rec.metrics.balanceMinutes > 0
                                ? 'text-emerald-600'
                                : rec.metrics.balanceMinutes < 0
                                ? 'text-red-600'
                                : 'text-slate-400'
                            }`}
                          >
                            {minutesToTime(rec.metrics.balanceMinutes, true)}
                          </td>
                          <td className="py-2.5 px-4">
                            <div className="flex flex-wrap items-center gap-1.5">
                              {rec.status === 'NORMAL' && (
                                <span className="text-slate-600">
                                  {rec.obs || (isAuto ? 'Intervalo pré-assinalado' : 'Jornada Regular')}
                                </span>
                              )}
                              {rec.status === 'NORMAL' && rec.metrics.balanceMinutes > 0 && (
                                <span
                                  className={`px-1.5 py-0.5 rounded text-[10px] font-semibold ${
                                    rec.metrics.authorizedOvertimeMinutes > 0
                                      ? 'bg-emerald-100 text-emerald-800'
                                      : 'bg-blue-100 text-blue-800'
                                  }`}
                                >
                                  {rec.metrics.authorizedOvertimeMinutes > 0 ? 'HE Autorizada ($)' : 'Banco de Horas'}
                                </span>
                              )}
                              {rec.status === 'FALTA_INJUSTIFICADA' && (
                                <span className="px-2 py-0.5 rounded bg-red-100 text-red-700 font-semibold">
                                  Falta Injustificada {rec.obs ? `- ${rec.obs}` : ''}
                                </span>
                              )}
                              {rec.status === 'FALTA_JUSTIFICADA' && (
                                <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-800 font-semibold">
                                  Falta Justificada {rec.obs ? `- ${rec.obs}` : ''}
                                </span>
                              )}
                              {rec.status === 'FOLGA_FERIADO' && (
                                <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-600 font-semibold">
                                  Folga / Feriado {rec.obs ? `- ${rec.obs}` : ''}
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="py-2.5 px-3 text-right no-print">
                            <button
                              onClick={() => handleEditRecord(rec)}
                              className="text-slate-400 hover:text-[#0F4C81] p-1 cursor-pointer"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => handleDeleteRecord(rec.id)}
                              className="text-slate-400 hover:text-red-600 p-1 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>

                {monthSummary.records.length > 0 && (
                  <tfoot className="bg-slate-100 border-t-2 border-slate-300 font-bold text-slate-800">
                    <tr>
                      <td colSpan={hasBreak ? '6' : '4'} className="py-3 px-4 text-right uppercase text-[11px] text-slate-600">
                        Totais Consolidados ({formatDateBR(monthSummary.startDate)} a {formatDateBR(monthSummary.endDate)}):
                      </td>
                      <td className="py-3 px-3 text-center font-mono">
                        {minutesToTime(monthSummary.totalWorked)}h
                      </td>
                      <td
                        className={`py-3 px-3 text-center font-mono ${
                          monthSummary.totalBalance >= 0 ? 'text-emerald-700' : 'text-red-600'
                        }`}
                      >
                        {minutesToTime(monthSummary.totalBalance, true)}h
                      </td>
                      <td colSpan="2" className="py-3 px-4 text-xs font-normal text-slate-600">
                        Previsto: <strong>{minutesToTime(monthSummary.totalExpected)}h</strong> • Líquido Estimado:{' '}
                        <strong className="text-[#0F4C81]">
                          {formatCurrency(monthSummary.estimatedNetSalary, hideSalary)}
                        </strong>
                      </td>
                    </tr>
                  </tfoot>
                )}
              </table>
            </div>
          </div>
        )}

        {/* ABA 3: CONFIGURAÇÕES & CONTRATO */}
        {activeTab === 'config' && (
          <div className="max-w-3xl mx-auto space-y-6">
            <SettingsForm
              profile={profile}
              isDemoAccount={isDemoMode}
              onDeleteAccount={handleDeleteAccount}
              onSave={async (updated) => {
                if (isDemoMode) {
                  setProfile(updated);
                  showToast('Regras atualizadas na sessão de teste (serão resetadas ao sair).');
                  return;
                }

                try {
                  const { error } = await supabase
                    .from('perfis_contrato')
                    .update({
                      nome_completo: updated.name,
                      cpf: updated.cpf,
                      salario_base: updated.baseSalary,
                      carga_horaria_mensal: updated.monthlyHours,
                      carga_horaria_diaria_minutos: updated.dailyHoursMinutes,
                      tolerancia_clt_ativa: updated.cltTolerance,
                      empresa_paga_hora_extra: updated.companyPaysOvertime,
                      percentual_hora_extra: updated.overtimePercent,
                      modo_intervalo: updated.breakMode === 'AUTO' ? 'AUTOMATICO' : 'MANUAL',
                      almoco_saida_padrao: `${updated.autoBreakStart}:00`,
                      almoco_volta_padrao: `${updated.autoBreakEnd}:00`,
                    })
                    .eq('user_id', session.user.id);

                  if (error) throw error;
                  await fetchUserData(session.user);
                  showToast('Contrato atualizado!');
                } catch {
                  showToast('Erro ao atualizar contrato.', 'error');
                }
              }}
            />
          </div>
        )}
      </main>
    </div>
  );
}

// --- TELA DE REDEFINIÇÃO DE SENHA (APÓS CLICAR NO LINK DO E-MAIL) ---
function ResetPasswordScreen({ onSuccess }) {
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [saving, setSaving] = useState(false);

  const handleUpdatePassword = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    if (newPassword.length < 6) {
      setErrorMsg('A nova senha deve ter no mínimo 6 dígitos.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setErrorMsg('As senhas digitadas não coincidem.');
      return;
    }

    setSaving(true);
    try {
      const { error } = await supabase.auth.updateUser({ password: newPassword });
      if (error) throw error;
      onSuccess();
    } catch (err) {
      setErrorMsg(err.message || 'Erro ao redefinir senha.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F4F6F9] flex flex-col justify-center py-10 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full mx-auto bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="bg-[#0F4C81] px-6 py-5 text-white">
          <div className="flex items-center gap-2.5">
            <KeyRound className="w-5 h-5" />
            <h1 className="text-lg font-bold">Criar Nova Senha</h1>
          </div>
          <p className="text-blue-100 text-xs mt-1">
            Digite abaixo a nova senha de acesso ao Meu Ponto Web.
          </p>
        </div>

        <form onSubmit={handleUpdatePassword} className="p-6 space-y-4">
          {errorMsg && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-xs font-medium">
              {errorMsg}
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Nova Senha (mín. 6 dígitos) *</label>
            <input
              type="password"
              required
              minLength={6}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="w-full border border-slate-300 rounded-lg px-3.5 py-2.5 text-sm focus:border-[#0F4C81] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Confirmar Nova Senha *</label>
            <input
              type="password"
              required
              minLength={6}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="w-full border border-slate-300 rounded-lg px-3.5 py-2.5 text-sm focus:border-[#0F4C81] focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={saving}
            className="w-full bg-[#0F4C81] hover:bg-[#0B3A63] text-white font-bold py-2.5 rounded-xl text-sm transition cursor-pointer disabled:opacity-60"
          >
            {saving ? 'Salvando nova senha...' : 'Salvar Nova Senha'}
          </button>
        </form>
      </div>
    </div>
  );
}

// --- TELA DE LOGIN (PADRÃO), CONTA TESTE E CADASTRO ---
function AuthScreen({ onAuthSuccess, onEnterDemo }) {
  const [isRegister, setIsRegister] = useState(false);
  const [isForgotPassword, setIsForgotPassword] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [cpf, setCpf] = useState('');
  const [baseSalary, setBaseSalary] = useState('');
  const [monthlyHours, setMonthlyHours] = useState('100');
  const [dailyHours, setDailyHours] = useState('04:00');
  const [companyPaysOvertime, setCompanyPaysOvertime] = useState(false);
  const [overtimePercent, setOvertimePercent] = useState('50');
  const [breakMode, setBreakMode] = useState('MANUAL');
  const [autoBreakStart, setAutoBreakStart] = useState('12:00');
  const [autoBreakEnd, setAutoBreakEnd] = useState('13:00');
  const [cltTolerance, setCltTolerance] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const calculatedHourlyRate =
    baseSalary && monthlyHours ? Number(baseSalary) / Number(monthlyHours) : 0;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');
    setSubmitting(true);

    try {
      if (isForgotPassword) {
        const { error } = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: window.location.origin,
        });
        if (error) throw error;
        setSuccessMsg('Link de recuperação enviado! Verifique sua caixa de entrada (e o spam) para redefinir sua senha.');
        return;
      }

      if (!isRegister) {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        return;
      }

      const { data: authData, error: signUpError } = await supabase.auth.signUp({ email, password });
      if (signUpError) throw signUpError;
      if (!authData?.user) throw new Error('Não foi possível criar o usuário.');

      const [dh, dm] = dailyHours.split(':').map(Number);
      const { error: profileError } = await supabase.from('perfis_contrato').insert({
        user_id: authData.user.id,
        nome_completo: name,
        cpf,
        salario_base: Number(baseSalary),
        carga_horaria_mensal: Number(monthlyHours),
        carga_horaria_diaria_minutos: dh * 60 + (dm || 0),
        tolerancia_clt_ativa: cltTolerance,
        empresa_paga_hora_extra: companyPaysOvertime,
        percentual_hora_extra: Number(overtimePercent),
        modo_intervalo: breakMode === 'AUTO' ? 'AUTOMATICO' : 'MANUAL',
        almoco_saida_padrao: `${autoBreakStart}:00`,
        almoco_volta_padrao: `${autoBreakEnd}:00`,
      });

      if (profileError) throw profileError;

      if (onAuthSuccess) {
        await onAuthSuccess(authData.user, 'Cadastro realizado com sucesso!');
      }
    } catch (err) {
      setErrorMsg(err.message || 'Erro na autenticação');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F4F6F9] flex flex-col justify-center py-10 px-4 sm:px-6 lg:px-8">
      <div
        className={`${
          isRegister ? 'max-w-2xl' : 'max-w-md'
        } w-full mx-auto bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden transition-all`}
      >
        <div className="bg-[#0F4C81] px-8 py-6 text-white">
          <BrandLogo size="lg" />
          <p className="text-blue-100 text-xs mt-3">
            {isRegister
              ? 'Preencha seus dados contratuais para criar sua conta.'
              : isForgotPassword
              ? 'Recupere o acesso à sua conta.'
              : 'Faça login para registrar e acompanhar sua jornada.'}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="p-8 space-y-5">
          {errorMsg && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-xs font-medium">
              {errorMsg}
            </div>
          )}

          {successMsg && (
            <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-medium flex items-center gap-2">
              <Mail className="w-4 h-4 shrink-0" />
              <span>{successMsg}</span>
            </div>
          )}

          {!isRegister ? (
            isForgotPassword ? (
              <div className="space-y-4">
                <div className="p-3.5 rounded-xl bg-blue-50/70 border border-blue-100 text-xs text-slate-700">
                  Informe o e-mail cadastrado na sua conta. Enviaremos um link para você criar uma nova senha.
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">E-mail cadastrado *</label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="seuemail@exemplo.com"
                    className="w-full border border-slate-300 rounded-lg px-3.5 py-2.5 text-sm focus:border-[#0F4C81] focus:outline-none"
                  />
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">E-mail *</label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="seuemail@exemplo.com"
                    className="w-full border border-slate-300 rounded-lg px-3.5 py-2.5 text-sm focus:border-[#0F4C81] focus:outline-none"
                  />
                </div>
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-xs font-semibold text-slate-600">Senha *</label>
                    <button
                      type="button"
                      onClick={() => {
                        setIsForgotPassword(true);
                        setErrorMsg('');
                        setSuccessMsg('');
                      }}
                      className="text-xs text-[#0F4C81] hover:underline font-medium cursor-pointer"
                    >
                      Esqueci minha senha
                    </button>
                  </div>
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full border border-slate-300 rounded-lg px-3.5 py-2.5 text-sm focus:border-[#0F4C81] focus:outline-none"
                  />
                </div>
              </div>
            )
          ) : (
            <>
              <div>
                <h2 className="text-xs font-bold uppercase tracking-wider text-[#0F4C81] mb-3 flex items-center gap-1.5">
                  <User className="w-4 h-4" /> 1. Dados de Acesso e Identificação
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Nome Completo *</label>
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="w-full border border-slate-300 rounded-lg px-3.5 py-2.5 text-sm focus:border-[#0F4C81] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">CPF *</label>
                    <input
                      type="text"
                      required
                      value={cpf}
                      onChange={(e) => setCpf(formatCPF(e.target.value))}
                      placeholder="000.000.000-00"
                      className="w-full border border-slate-300 rounded-lg px-3.5 py-2.5 text-sm font-mono focus:border-[#0F4C81] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">E-mail *</label>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full border border-slate-300 rounded-lg px-3.5 py-2.5 text-sm focus:border-[#0F4C81] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Senha (mín. 6 dígitos) *</label>
                    <input
                      type="password"
                      minLength={6}
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="w-full border border-slate-300 rounded-lg px-3.5 py-2.5 text-sm focus:border-[#0F4C81] focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              <div className="bg-slate-50 p-5 rounded-xl border border-slate-200/80 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-xs font-bold uppercase tracking-wider text-emerald-700 flex items-center gap-1.5">
                    <Lock className="w-4 h-4" /> 2. Remuneração Confidencial
                  </h2>
                  <span className="text-[11px] bg-emerald-100 text-emerald-800 px-2.5 py-0.5 rounded-full font-medium flex items-center gap-1">
                    <Lock className="w-3 h-3" /> Protegido por RLS
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Salário Base Mensal (R$) *</label>
                    <input
                      type="number"
                      step="0.01"
                      required
                      value={baseSalary}
                      onChange={(e) => setBaseSalary(e.target.value)}
                      placeholder="1200.00"
                      className="w-full border border-slate-300 rounded-lg px-3.5 py-2.5 text-sm font-semibold bg-white focus:border-[#0F4C81] focus:outline-none"
                    />
                  </div>

                  <div className="bg-white border border-slate-200 rounded-lg px-3.5 py-2 flex flex-col justify-center">
                    <span className="text-[11px] text-slate-500">Valor Hora Normal</span>
                    <span className="text-base font-bold text-[#0F4C81]">
                      {formatCurrency(calculatedHourlyRate)}/h
                    </span>
                  </div>
                </div>

                <div className="pt-2 border-t border-slate-200/80">
                  <label className="flex items-center justify-between cursor-pointer">
                    <div>
                      <span className="text-xs font-bold text-slate-800 block">
                        A empresa paga Hora Extra em dinheiro?
                      </span>
                      <span className="text-[11px] text-slate-500">
                        Ative apenas se a empresa remunerar horas extras autorizadas
                      </span>
                    </div>
                    <input
                      type="checkbox"
                      checked={companyPaysOvertime}
                      onChange={(e) => setCompanyPaysOvertime(e.target.checked)}
                      className="w-4 h-4 accent-[#0F4C81]"
                    />
                  </label>

                  {companyPaysOvertime && (
                    <div className="mt-3 sm:w-1/2">
                      <label className="block text-xs font-semibold text-slate-600 mb-1">
                        Adicional Hora Extra (%)
                      </label>
                      <input
                        type="number"
                        value={overtimePercent}
                        onChange={(e) => setOvertimePercent(e.target.value)}
                        className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white focus:border-[#0F4C81] focus:outline-none"
                      />
                    </div>
                  )}
                </div>
              </div>

              <div>
                <h2 className="text-xs font-bold uppercase tracking-wider text-[#0F4C81] mb-3 flex items-center gap-1.5">
                  <Briefcase className="w-4 h-4" /> 3. Regras da Jornada e Intervalo
                </h2>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Carga Horária Mensal</label>
                    <select
                      value={monthlyHours}
                      onChange={(e) => {
                        const val = e.target.value;
                        setMonthlyHours(val);
                        setDailyHours(getDailyHoursFromMonthly(val));
                      }}
                      className="w-full border border-slate-300 rounded-lg px-3 py-2.5 text-sm bg-white focus:border-[#0F4C81] focus:outline-none"
                    >
                      <option value="220">220 horas (CLT 44h/sem - 8h/dia)</option>
                      <option value="200">200 horas (40h/sem - 8h/dia)</option>
                      <option value="180">180 horas (36h/sem - 6h/dia)</option>
                      <option value="150">150 horas (Estágio 30h/sem - 6h/dia)</option>
                      <option value="120">120 horas (Estágio 20h/sem - 4h/dia)</option>
                      <option value="100">100 horas (Estágio 20h/sem - 4h/dia)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Jornada Diária Padrão</label>
                    <input
                      type="time"
                      value={dailyHours}
                      onChange={(e) => {
                        const val = e.target.value;
                        setDailyHours(val);
                        const suggestedMonthly = getMonthlyHoursFromDaily(val);
                        if (suggestedMonthly) setMonthlyHours(suggestedMonthly);
                      }}
                      className="w-full border border-slate-300 rounded-lg px-3 py-2.5 text-sm font-mono focus:border-[#0F4C81] focus:outline-none"
                    />
                  </div>
                </div>

                {dailyHours !== '04:00' && (
                  <>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-4">
                      <button
                        type="button"
                        onClick={() => setBreakMode('MANUAL')}
                        className={`p-3.5 rounded-xl border text-left transition cursor-pointer ${
                          breakMode === 'MANUAL'
                            ? 'border-[#0F4C81] bg-blue-50/60 ring-1 ring-[#0F4C81]'
                            : 'border-slate-200 hover:bg-slate-50'
                        }`}
                      >
                        <div className="font-bold text-sm text-slate-800">4 Batidas Manuais</div>
                        <p className="text-xs text-slate-500 mt-0.5">
                          Digita Entrada, Saída Almoço, Volta Almoço e Saída.
                        </p>
                      </button>

                      <button
                        type="button"
                        onClick={() => setBreakMode('AUTO')}
                        className={`p-3.5 rounded-xl border text-left transition cursor-pointer ${
                          breakMode === 'AUTO'
                            ? 'border-[#0F4C81] bg-blue-50/60 ring-1 ring-[#0F4C81]'
                            : 'border-slate-200 hover:bg-slate-50'
                        }`}
                      >
                        <div className="font-bold text-sm text-slate-800">Intervalo / Almoço Automático</div>
                        <p className="text-xs text-slate-500 mt-0.5">
                          Intervalo pré-assinalado pela empresa (apenas Entrada e Saída).
                        </p>
                      </button>
                    </div>

                    {breakMode === 'AUTO' && (
                      <div className="mb-4 p-4 rounded-xl border border-blue-200 bg-blue-50/50 space-y-3">
                        <span className="text-xs font-bold text-[#0F4C81] flex items-center gap-1.5">
                          <Coffee className="w-4 h-4" /> Horário Padrão de Intervalo Pré-assinalado
                        </span>
                        <div className="grid grid-cols-2 gap-4">
                          <div>
                            <label className="block text-xs font-semibold text-slate-600 mb-1">
                              Saída Almoço Padrão *
                            </label>
                            <input
                              type="time"
                              required
                              value={autoBreakStart}
                              onChange={(e) => setAutoBreakStart(e.target.value)}
                              className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm font-mono bg-white focus:border-[#0F4C81] focus:outline-none"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-semibold text-slate-600 mb-1">
                              Volta Almoço Padrão *
                            </label>
                            <input
                              type="time"
                              required
                              value={autoBreakEnd}
                              onChange={(e) => setAutoBreakEnd(e.target.value)}
                              className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm font-mono bg-white focus:border-[#0F4C81] focus:outline-none"
                            />
                          </div>
                        </div>
                      </div>
                    )}
                  </>
                )}

                <label className="flex items-center gap-2.5 text-xs text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={cltTolerance}
                    onChange={(e) => setCltTolerance(e.target.checked)}
                    className="rounded border-slate-300 text-[#0F4C81] focus:ring-[#0F4C81]"
                  />
                  Aplicar tolerância padrão CLT de <strong>10 minutos diários</strong> (Art. 58 § 1º)
                </label>
              </div>
            </>
          )}

          <div className="space-y-3">
            <button
              type="submit"
              disabled={submitting}
              className="w-full bg-[#0F4C81] hover:bg-[#0B3A63] text-white font-bold py-3 rounded-xl text-sm transition shadow-sm cursor-pointer disabled:opacity-60"
            >
              {submitting
                ? 'Processando...'
                : isForgotPassword
                ? 'Enviar Link de Recuperação'
                : isRegister
                ? 'Salvar e Acessar Painel'
                : 'Entrar'}
            </button>

            {/* BOTÃO DE CONTA TESTE (SANDBOX EM MEMÓRIA - ZERA AO SAIR) */}
            {!isRegister && !isForgotPassword && (
              <button
                type="button"
                onClick={onEnterDemo}
                disabled={submitting}
                className="w-full bg-emerald-50 hover:bg-emerald-100/80 text-emerald-800 border border-emerald-200 font-bold py-2.5 rounded-xl text-xs transition flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
              >
                <PlayCircle className="w-4 h-4 text-emerald-600" />
                Conta Teste
              </button>
            )}
          </div>

          {/* RODAPÉ COMPACTO PARA ALTERNAR ENTRE LOGIN E CADASTRO */}
          <div className="pt-3 border-t border-slate-100 text-center">
            {isForgotPassword ? (
              <button
                type="button"
                onClick={() => {
                  setIsForgotPassword(false);
                  setErrorMsg('');
                  setSuccessMsg('');
                }}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-[#0F4C81] cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Voltar para o login
              </button>
            ) : isRegister ? (
              <p className="text-xs text-slate-500">
                Já possui uma conta?{' '}
                <button
                  type="button"
                  onClick={() => {
                    setIsRegister(false);
                    setErrorMsg('');
                    setSuccessMsg('');
                  }}
                  className="text-[#0F4C81] font-bold hover:underline cursor-pointer"
                >
                  Fazer login
                </button>
              </p>
            ) : (
              <p className="text-xs text-slate-500">
                Primeiro acesso?{' '}
                <button
                  type="button"
                  onClick={() => {
                    setIsRegister(true);
                    setErrorMsg('');
                    setSuccessMsg('');
                  }}
                  className="text-[#0F4C81] font-bold hover:underline cursor-pointer"
                >
                  Criar cadastro
                </button>
              </p>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}

// --- FORMULÁRIO DE CONFIGURAÇÕES & EXCLUSÃO DE CONTA ---
function SettingsForm({ profile, isDemoAccount, onSave, onDeleteAccount }) {
  const [name, setName] = useState(profile.name);
  const [cpf, setCpf] = useState(profile.cpf);
  const [baseSalary, setBaseSalary] = useState(String(profile.baseSalary));
  const [monthlyHours, setMonthlyHours] = useState(String(profile.monthlyHours));
  const [dailyHours, setDailyHours] = useState(minutesToTime(profile.dailyHoursMinutes));
  const [companyPaysOvertime, setCompanyPaysOvertime] = useState(Boolean(profile.companyPaysOvertime));
  const [overtimePercent, setOvertimePercent] = useState(String(profile.overtimePercent || 50));
  const [breakMode, setBreakMode] = useState(profile.breakMode);
  const [autoBreakStart, setAutoBreakStart] = useState(profile.autoBreakStart || '12:00');
  const [autoBreakEnd, setAutoBreakEnd] = useState(profile.autoBreakEnd || '13:00');
  const [cltTolerance, setCltTolerance] = useState(profile.cltTolerance);

  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deleteText, setDeleteText] = useState('');
  const [deleting, setDeleting] = useState(false);

  const handleSave = (e) => {
    e.preventDefault();
    const [dh, dm] = dailyHours.split(':').map(Number);
    onSave({
      ...profile,
      name,
      cpf,
      baseSalary: Number(baseSalary),
      monthlyHours: Number(monthlyHours),
      dailyHoursMinutes: dh * 60 + (dm || 0),
      companyPaysOvertime,
      overtimePercent: Number(overtimePercent),
      breakMode,
      autoBreakStart,
      autoBreakEnd,
      cltTolerance,
    });
  };

  const handleConfirmDelete = async () => {
    if (deleteText.trim().toUpperCase() !== 'EXCLUIR') return;
    setDeleting(true);
    await onDeleteAccount();
    setDeleting(false);
  };

  return (
    <div className="space-y-6">
      <form onSubmit={handleSave} className="bg-white rounded-xl border border-slate-200 shadow-xs p-6 space-y-5">
        <div className="border-b border-slate-200 pb-3 flex items-center justify-between">
          <div>
            <h3 className="font-bold text-slate-800 text-base">Dados Contratuais & Regras de Cálculo</h3>
            <p className="text-xs text-slate-500">
              {isDemoAccount
                ? 'Alterações feitas aqui valem apenas durante esta sessão de demonstração.'
                : 'Seus dados ficam protegidos por Row Level Security (RLS).'}
            </p>
          </div>
          <span className="text-xs bg-emerald-50 text-emerald-700 border border-emerald-200 px-2.5 py-1 rounded-full font-medium flex items-center gap-1">
            <Lock className="w-3 h-3" /> {isDemoAccount ? 'Modo Teste' : 'Protegido'}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Nome Completo</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">CPF</label>
            <input
              type="text"
              value={cpf}
              onChange={(e) => setCpf(formatCPF(e.target.value))}
              className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm font-mono"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Salário Base (R$)</label>
            <input
              type="number"
              step="0.01"
              value={baseSalary}
              onChange={(e) => setBaseSalary(e.target.value)}
              className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm font-semibold"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Carga Mensal (h)</label>
            <input
              type="number"
              value={monthlyHours}
              onChange={(e) => {
                const val = e.target.value;
                setMonthlyHours(val);
                if (Number(val) > 0) {
                  setDailyHours(getDailyHoursFromMonthly(val));
                }
              }}
              className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Jornada Diária</label>
            <input
              type="time"
              value={dailyHours}
              onChange={(e) => {
                const val = e.target.value;
                setDailyHours(val);
                const suggestedMonthly = getMonthlyHoursFromDaily(val);
                if (suggestedMonthly) setMonthlyHours(suggestedMonthly);
              }}
              className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm font-mono"
            />
          </div>
        </div>

        <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
          <label className="flex items-center justify-between cursor-pointer">
            <div>
              <span className="text-xs font-bold text-slate-800 block">
                A empresa paga Hora Extra em dinheiro?
              </span>
              <span className="text-[11px] text-slate-500">
                Define se horas extras autorizadas entram na previsão salarial
              </span>
            </div>
            <input
              type="checkbox"
              checked={companyPaysOvertime}
              onChange={(e) => setCompanyPaysOvertime(e.target.checked)}
              className="w-4 h-4 accent-[#0F4C81]"
            />
          </label>

          {companyPaysOvertime && (
            <div className="sm:w-1/3 pt-1">
              <label className="block text-xs font-semibold text-slate-600 mb-1">Adicional HE (%)</label>
              <input
                type="number"
                value={overtimePercent}
                onChange={(e) => setOvertimePercent(e.target.value)}
                className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white"
              />
            </div>
          )}
        </div>

        {dailyHours !== '04:00' && (
          <div className="space-y-3">
            <label className="block text-xs font-semibold text-slate-600">Regra de Intervalo / Almoço</label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setBreakMode('MANUAL')}
                className={`p-3 rounded-lg border text-left text-xs cursor-pointer ${
                  breakMode === 'MANUAL' ? 'border-[#0F4C81] bg-blue-50 font-semibold' : 'border-slate-200'
                }`}
              >
                4 Batidas Manuais (Digita Saída e Volta do Almoço)
              </button>
              <button
                type="button"
                onClick={() => setBreakMode('AUTO')}
                className={`p-3 rounded-lg border text-left text-xs cursor-pointer ${
                  breakMode === 'AUTO' ? 'border-[#0F4C81] bg-blue-50 font-semibold' : 'border-slate-200'
                }`}
              >
                Intervalo / Almoço Automático (Pré-assinalado)
              </button>
            </div>

            {breakMode === 'AUTO' && (
              <div className="grid grid-cols-2 gap-4 p-3.5 rounded-lg bg-blue-50/50 border border-blue-200">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Saída Almoço Padrão</label>
                  <input
                    type="time"
                    required
                    value={autoBreakStart}
                    onChange={(e) => setAutoBreakStart(e.target.value)}
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm font-mono bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Volta Almoço Padrão</label>
                  <input
                    type="time"
                    required
                    value={autoBreakEnd}
                    onChange={(e) => setAutoBreakEnd(e.target.value)}
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm font-mono bg-white"
                  />
                </div>
              </div>
            )}
          </div>
        )}

        <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
          <input
            type="checkbox"
            checked={cltTolerance}
            onChange={(e) => setCltTolerance(e.target.checked)}
          />
          Aplicar tolerância CLT de 10 minutos diários
        </label>

        <div className="flex justify-end">
          <button
            type="submit"
            className="bg-[#0F4C81] hover:bg-[#0B3A63] text-white font-semibold px-5 py-2.5 rounded-lg text-sm cursor-pointer"
          >
            Salvar
          </button>
        </div>
      </form>

      {/* ZONA DE PERIGO: EXCLUSÃO DEFINITIVA DA CONTA E DOS PONTOS */}
      {!isDemoAccount && (
        <div className="bg-white rounded-xl border border-red-200 shadow-xs p-6 space-y-4">
          <div className="flex items-start gap-3">
            <div className="p-2 bg-red-50 text-red-600 rounded-lg shrink-0">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-red-700 text-base">Excluir Conta e Apagar Todos os Registros</h3>
              <p className="text-xs text-slate-600 mt-1">
                Ao excluir sua conta, todos os seus pontos registrados, histórico de horas e dados contratuais serão
                removidos permanentemente do banco de dados. Esta ação não pode ser desfeita.
              </p>
            </div>
          </div>

          {!showDeleteConfirm ? (
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setShowDeleteConfirm(true)}
                className="border border-red-300 text-red-600 hover:bg-red-50 font-semibold px-4 py-2 rounded-lg text-xs transition cursor-pointer"
              >
                Excluir Minha Conta
              </button>
            </div>
          ) : (
            <div className="p-4 rounded-xl bg-red-50/70 border border-red-200 space-y-3">
              <p className="text-xs font-semibold text-red-800">
                Para confirmar a exclusão definitiva da sua conta e de todos os pontos registrados, digite{' '}
                <span className="font-mono bg-red-100 px-1.5 py-0.5 rounded">EXCLUIR</span> abaixo:
              </p>
              <div className="flex flex-col sm:flex-row gap-3">
                <input
                  type="text"
                  value={deleteText}
                  onChange={(e) => setDeleteText(e.target.value)}
                  placeholder="Digite EXCLUIR"
                  className="flex-1 border border-red-300 rounded-lg px-3 py-2 text-sm bg-white focus:outline-none focus:border-red-600"
                />
                <button
                  type="button"
                  disabled={deleteText.trim().toUpperCase() !== 'EXCLUIR' || deleting}
                  onClick={handleConfirmDelete}
                  className="bg-red-600 hover:bg-red-700 disabled:opacity-50 text-white font-bold px-4 py-2 rounded-lg text-xs transition cursor-pointer"
                >
                  {deleting ? 'Excluindo tudo...' : 'Confirmar Exclusão Permanente'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowDeleteConfirm(false);
                    setDeleteText('');
                  }}
                  className="border border-slate-300 bg-white text-slate-600 hover:bg-slate-50 font-semibold px-3 py-2 rounded-lg text-xs cursor-pointer"
                >
                  Cancelar
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
