import React, { useState, useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid,
  PieChart, Pie, Cell
} from 'recharts';
import {
  LayoutDashboard, Repeat, FileText, CreditCard, RefreshCw,
  Package, Users, RotateCcw, ShieldCheck, User as UserIcon,
  DollarSign, TrendingUp, AlertTriangle, Menu, X, LogOut, Plus, Download, Eye, Sun, Moon
} from 'lucide-react';
import { KpiCard, StatusBadge, SectionHeader, SurfaceCard } from './components/SaaSPrimitives';
import BillFlow3DScene from './components/BillFlow3DScene';
import Scroll3DSection from './components/Scroll3DSection';
import ScrollProgressBar from './components/ScrollProgressBar';

const API_BASE_URL = 'http://127.0.0.1:8000/api/v1';
const PLAN_BAR_COLORS = ['#8B5CF6', '#14B8A6', '#A855F7', '#2DD4BF', '#6366F1', '#06B6D4'];

export default function App() {
  const [activeTab, setActiveTab] = useState('signin'); // 'signin' | 'signup'
  const [navSection, setNavSection] = useState('dashboard'); // default to Overview dashboard
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [theme, setTheme] = useState(() => localStorage.getItem('billflow_theme') || 'dark');
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Form states for Auth
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  // Invoice States (Task 1)
  const [invoices, setInvoices] = useState([]);
  const [invLoading, setInvLoading] = useState(false);
  const [searchFilter, setSearchFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [startDateFilter, setStartDateFilter] = useState('');
  const [endDateFilter, setEndDateFilter] = useState('');
  const [selectedInvoice, setSelectedInvoice] = useState(null);

  // Generate Invoice Modal
  const [isGenerateModalOpen, setIsGenerateModalOpen] = useState(false);
  const [selectedSubId, setSelectedSubId] = useState('');
  const [taxRate, setTaxRate] = useState('0.10');
  const [genLoading, setGenLoading] = useState(false);
  const [genError, setGenError] = useState('');

  // Subscriptions & Proration States (Task 2)
  const [subscriptions, setSubscriptions] = useState([]);
  const [plans, setPlans] = useState([]);
  const [subsLoading, setSubsLoading] = useState(false);
  const [isPlanChangeModalOpen, setIsPlanChangeModalOpen] = useState(false);
  const [selectedSubForChange, setSelectedSubForChange] = useState(null);
  const [targetPlanId, setTargetPlanId] = useState('');
  const [prorationPreview, setProrationPreview] = useState(null);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [planChangeError, setPlanChangeError] = useState('');
  const [confirmLoading, setConfirmLoading] = useState(false);
  const [planHistory, setPlanHistory] = useState([]);

  // Payment Gateway & Webhook States (Task 3)
  const [payments, setPayments] = useState([]);
  const [payLoading, setPayLoading] = useState(false);
  const [payStatusFilter, setPayStatusFilter] = useState('');
  const [selectedPayment, setSelectedPayment] = useState(null);
  const [isProcessModalOpen, setIsProcessModalOpen] = useState(false);
  const [processInvoiceId, setProcessInvoiceId] = useState('');
  const [processAmount, setProcessAmount] = useState('');
  const [simulateMode, setSimulateMode] = useState('random'); // 'random' | 'success' | 'failure'
  const [processLoading, setProcessLoading] = useState(false);
  const [processResult, setProcessResult] = useState(null);
  const [processError, setProcessError] = useState('');

  // Dunning & Payment Retries States (Task 4)
  const [dunningQueue, setDunningQueue] = useState([]);
  const [dunningLoading, setDunningLoading] = useState(false);
  const [dunningFeedback, setDunningFeedback] = useState(null);
  const [dunningError, setDunningError] = useState('');
  const [dunningForceMode, setDunningForceMode] = useState(''); // '' (random) | 'success' | 'failed'

  // Admin Dashboard States (M3 - Task 1)
  const [dashSummary, setDashSummary] = useState(null);
  const [dashRevByPlan, setDashRevByPlan] = useState([]);
  const [dashMetrics, setDashMetrics] = useState(null);
  const [dashLoading, setDashLoading] = useState(false);

  // Plans & Customers States (M1)
  const [customers, setCustomers] = useState([]);
  const [custLoading, setCustLoading] = useState(false);
  const [isPlanModalOpen, setIsPlanModalOpen] = useState(false);
  const [planForm, setPlanForm] = useState({ name: '', code: '', price: '', billing_interval: 'monthly', trial_days: '14', description: '' });
  const [planFormError, setPlanFormError] = useState('');
  const [isCustModalOpen, setIsCustModalOpen] = useState(false);
  const [custForm, setCustForm] = useState({ name: '', email: '', company_name: '', country: 'US', currency: 'USD' });
  const [custFormError, setCustFormError] = useState('');

  // Create Subscription & Billing Cycles States
  const [isCreateSubModalOpen, setIsCreateSubModalOpen] = useState(false);
  const [newSubForm, setNewSubForm] = useState({ customer_id: '', plan_id: '', start_with_trial: true });
  const [newSubError, setNewSubError] = useState('');
  const [subActionMsg, setSubActionMsg] = useState('');
  const [billingCycles, setBillingCycles] = useState([]);
  const [selectedSubCyclesId, setSelectedSubCyclesId] = useState(null);

  // Audit Logs States
  const [auditLogs, setAuditLogs] = useState([]);
  const [auditLoading, setAuditLoading] = useState(false);
  const [auditEntityFilter, setAuditEntityFilter] = useState('');
  const [auditCustomerFilter, setAuditCustomerFilter] = useState('');
  const [auditActionFilter, setAuditActionFilter] = useState('');
  const [auditStartDate, setAuditStartDate] = useState('');
  const [auditEndDate, setAuditEndDate] = useState('');

  // Customer Billing Timeline & Activity Summary (M3 - Task 3)
  const [selectedCustomerHistory, setSelectedCustomerHistory] = useState(null);
  const [selectedCustomerSummary, setSelectedCustomerSummary] = useState(null);
  const [custTimelineLoading, setCustTimelineLoading] = useState(false);

  // Tax Summary & Refunds States
  const [taxSummary, setTaxSummary] = useState(null);
  const [refunds, setRefunds] = useState([]);
  const [refundLoading, setRefundLoading] = useState(false);
  const [isRefundModalOpen, setIsRefundModalOpen] = useState(false);
  const [refundForm, setRefundForm] = useState({ invoice_id: '', reason: 'Customer cancellation refund', prorate_unused: false, cancel_subscription: false });
  const [refundError, setRefundError] = useState('');
  const [refundMsg, setRefundMsg] = useState('');

  // Sync Dark / Light theme class on <html>
  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('light', theme === 'light');
    root.classList.toggle('dark', theme === 'dark');
    localStorage.setItem('billflow_theme', theme);
  }, [theme]);

  // Check for saved token on load
  useEffect(() => {
    const token = localStorage.getItem('billflow_token');
    if (token) {
      fetchUserProfile(token);
    }
  }, []);

  // Load all continuous-scroll sections when authenticated
  useEffect(() => {
    if (user) {
      fetchDashboard();
      fetchSubscriptionsAndPlans();
      fetchCustomers();
      fetchInvoices();
      fetchPayments();
      fetchDunningQueue();
      fetchRefunds();
      fetchAuditLogs();
    }
  }, [user]);

  // Reactive filter updates
  useEffect(() => {
    if (user) fetchInvoices();
  }, [searchFilter, statusFilter, startDateFilter, endDateFilter]);

  useEffect(() => {
    if (user) fetchPayments();
  }, [payStatusFilter]);

  useEffect(() => {
    if (user) fetchAuditLogs();
  }, [auditEntityFilter, auditCustomerFilter, auditActionFilter, auditStartDate, auditEndDate]);

  const scrollToSection = (id) => {
    setNavSection(id);
    setMobileNavOpen(false);
    const el = document.getElementById(`section-${id}`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const fetchUserProfile = async (token) => {
    try {
      setLoading(true);
      const res = await fetch(`${API_BASE_URL}/auth/me`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        const userData = await res.json();
        setUser(userData);
      } else {
        localStorage.removeItem('billflow_token');
        setUser(null);
      }
    } catch (err) {
      console.error('Error fetching user profile:', err);
      localStorage.removeItem('billflow_token');
      setUser(null);
    } finally {
      setLoading(false);
    }
  };

  const handleSignIn = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');
    setLoading(true);

    try {
      const res = await fetch(`${API_BASE_URL}/auth/signin`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || 'Sign in failed.');

      localStorage.setItem('billflow_token', data.access_token);
      setUser(data.user);
      setPassword('');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleSignUp = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');
    setLoading(true);

    try {
      const res = await fetch(`${API_BASE_URL}/auth/signup`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, password })
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || 'Registration failed.');

      localStorage.setItem('billflow_token', data.access_token);
      setUser(data.user);
      setName('');
      setEmail('');
      setPassword('');
      setSuccessMsg('Account registered successfully!');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleSignOut = () => {
    localStorage.removeItem('billflow_token');
    setUser(null);
    setError('');
    setSuccessMsg('');
    setActiveTab('signin');
  };

  const fetchInvoices = async () => {
    try {
      setInvLoading(true);
      const params = new URLSearchParams();
      if (searchFilter.trim()) params.append('search', searchFilter.trim());
      if (statusFilter.trim()) params.append('status', statusFilter.trim());
      if (startDateFilter.trim()) params.append('start_date', startDateFilter.trim());
      if (endDateFilter.trim()) params.append('end_date', endDateFilter.trim());

      const res = await fetch(`${API_BASE_URL}/invoices?${params.toString()}`);
      if (res.ok) {
        const data = await res.json();
        setInvoices(data);
      }
    } catch (err) {
      console.error('Failed to fetch invoices:', err);
    } finally {
      setInvLoading(false);
    }
  };

  const fetchSubscriptionsAndPlans = async () => {
    try {
      setSubsLoading(true);
      const [subsRes, plansRes] = await Promise.all([
        fetch(`${API_BASE_URL}/subscriptions`),
        fetch(`${API_BASE_URL}/plans`)
      ]);
      if (subsRes.ok && plansRes.ok) {
        const subsData = await subsRes.json();
        const plansData = await plansRes.json();
        setSubscriptions(subsData);
        setPlans(plansData);
        if (subsData.length > 0) {
          fetchPlanHistory(subsData[0].id);
        }
      }
    } catch (err) {
      console.error('Failed to load subscriptions & plans:', err);
    } finally {
      setSubsLoading(false);
    }
  };

  const fetchPlanHistory = async (subId) => {
    try {
      const res = await fetch(`${API_BASE_URL}/subscriptions/${subId}/plan-history`);
      if (res.ok) {
        const historyData = await res.json();
        setPlanHistory(historyData);
      }
    } catch (err) {
      console.error('Failed to load plan history:', err);
    }
  };

  const openPlanChangeModal = (sub) => {
    setSelectedSubForChange(sub);
    setTargetPlanId('');
    setProrationPreview(null);
    setPlanChangeError('');
    setIsPlanChangeModalOpen(true);
  };

  const handleTargetPlanSelect = async (newPlanId) => {
    setTargetPlanId(newPlanId);
    setPlanChangeError('');
    setProrationPreview(null);
    setPreviewLoading(true);

    try {
      const res = await fetch(`${API_BASE_URL}/subscriptions/${selectedSubForChange.id}/proration-preview`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ new_plan_id: newPlanId })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || 'Failed to calculate proration preview');
      setProrationPreview(data);
    } catch (err) {
      setPlanChangeError(err.message);
    } finally {
      setPreviewLoading(false);
    }
  };

  const handleConfirmPlanChange = async () => {
    if (!selectedSubForChange || !targetPlanId) return;
    setPlanChangeError('');
    setConfirmLoading(true);

    try {
      const res = await fetch(`${API_BASE_URL}/subscriptions/${selectedSubForChange.id}/change-plan`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ new_plan_id: targetPlanId, prorate: true })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || 'Plan upgrade failed');

      setIsPlanChangeModalOpen(false);
      await fetchSubscriptionsAndPlans();
      fetchPlanHistory(selectedSubForChange.id);
    } catch (err) {
      setPlanChangeError(err.message);
    } finally {
      setConfirmLoading(false);
    }
  };

  const openGenerateModal = async () => {
    setGenError('');
    setIsGenerateModalOpen(true);
    try {
      const res = await fetch(`${API_BASE_URL}/subscriptions`);
      if (res.ok) {
        const data = await res.json();
        setSubscriptions(data);
        if (data.length > 0) setSelectedSubId(data[0].id);
      }
    } catch (err) {
      setGenError('Failed to load subscriptions');
    }
  };

  const handleGenerateInvoice = async (e) => {
    e.preventDefault();
    setGenError('');
    setGenLoading(true);

    try {
      const res = await fetch(`${API_BASE_URL}/invoices/generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          subscription_id: selectedSubId,
          tax_rate: parseFloat(taxRate) || 0.10
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || 'Invoice generation failed');

      setIsGenerateModalOpen(false);
      fetchInvoices();
      setSelectedInvoice(data);
    } catch (err) {
      setGenError(err.message);
    } finally {
      setGenLoading(false);
    }
  };

  const fetchPayments = async () => {
    try {
      setPayLoading(true);
      const params = new URLSearchParams();
      if (payStatusFilter.trim()) params.append('status', payStatusFilter.trim());
      const res = await fetch(`${API_BASE_URL}/payments?${params.toString()}`);
      if (res.ok) {
        const data = await res.json();
        setPayments(data);
      }
    } catch (err) {
      console.error('Failed to fetch payments:', err);
    } finally {
      setPayLoading(false);
    }
  };

  const openProcessPaymentModal = (invoice = null) => {
    const unpaidList = invoices.filter((inv) => (inv.status || '').toLowerCase() === 'unpaid');
    if (invoice) {
      setProcessInvoiceId(String(invoice.id));
      setProcessAmount(parseFloat(invoice.total_amount).toFixed(2));
    } else if (unpaidList.length > 0) {
      setProcessInvoiceId(String(unpaidList[0].id));
      setProcessAmount(parseFloat(unpaidList[0].total_amount).toFixed(2));
    } else {
      setProcessInvoiceId('');
      setProcessAmount('');
    }
    setSimulateMode('random');
    setProcessResult(null);
    setProcessError('');
    setIsProcessModalOpen(true);
  };

  const handleProcessPaymentSubmit = async (e) => {
    e.preventDefault();
    if (!processInvoiceId || !processAmount) {
      setProcessError('Please select an Invoice and enter an Amount');
      return;
    }
    setProcessLoading(true);
    setProcessError('');
    setProcessResult(null);

    try {
      const forceStatus =
        simulateMode === 'random'
          ? null
          : simulateMode === 'failure'
          ? 'failed'
          : 'success';

      const res = await fetch(`${API_BASE_URL}/payments/process`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          invoice_id: processInvoiceId.trim(),
          amount: parseFloat(processAmount),
          force_status: forceStatus
        })
      });
      const data = await res.json();
      if (!res.ok) {
        const errMsg = Array.isArray(data.detail)
          ? data.detail.map((d) => d.msg || JSON.stringify(d)).join(', ')
          : typeof data.detail === 'object'
          ? JSON.stringify(data.detail)
          : data.detail || 'Payment processing failed';
        throw new Error(errMsg);
      }
      setProcessResult(data);
      fetchPayments();
      fetchInvoices();
    } catch (err) {
      setProcessError(err.message);
    } finally {
      setProcessLoading(false);
    }
  };

  const fetchDunningQueue = async () => {
    try {
      setDunningLoading(true);
      setDunningError('');
      const res = await fetch(`${API_BASE_URL}/dunning/queue`);
      if (res.ok) {
        const data = await res.json();
        setDunningQueue(data);
      }
    } catch (err) {
      setDunningError('Failed to fetch dunning queue');
    } finally {
      setDunningLoading(false);
    }
  };

  const handleRetryDunningInvoice = async (invoiceId) => {
    try {
      setDunningLoading(true);
      setDunningError('');
      setDunningFeedback(null);
      const res = await fetch(`${API_BASE_URL}/dunning/retry/${invoiceId}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ force_status: dunningForceMode || null })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || 'Dunning retry failed');
      setDunningFeedback(data);
      await fetchDunningQueue();
      fetchInvoices();
      fetchPayments();
    } catch (err) {
      setDunningError(err.message);
    } finally {
      setDunningLoading(false);
    }
  };

  const handleRunDunningBatch = async () => {
    try {
      setDunningLoading(true);
      setDunningError('');
      setDunningFeedback(null);
      const res = await fetch(`${API_BASE_URL}/dunning/process-all`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ force_status: dunningForceMode || null })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || 'Dunning batch failed');
      setDunningFeedback({
        message: `Batch complete: ${data.processed_count} processed (${data.recovered_count} recovered, ${data.failed_count} failed, ${data.cancelled_count} cancelled).`,
        outcome: data.recovered_count > 0 ? 'recovered' : 'failed'
      });
      await fetchDunningQueue();
      fetchInvoices();
      fetchPayments();
    } catch (err) {
      setDunningError(err.message);
    } finally {
      setDunningLoading(false);
    }
  };

  const fetchDashboard = async () => {
    try {
      setDashLoading(true);
      const [sumRes, revRes, metRes, taxRes, dunRes, invRes] = await Promise.all([
        fetch(`${API_BASE_URL}/dashboard/summary`),
        fetch(`${API_BASE_URL}/dashboard/revenue-by-plan`),
        fetch(`${API_BASE_URL}/dashboard/subscription-metrics`),
        fetch(`${API_BASE_URL}/invoices/tax-summary`),
        fetch(`${API_BASE_URL}/dunning/queue`),
        fetch(`${API_BASE_URL}/invoices`),
      ]);
      if (sumRes.ok) setDashSummary(await sumRes.json());
      if (revRes.ok) setDashRevByPlan(await revRes.json());
      if (metRes.ok) setDashMetrics(await metRes.json());
      if (taxRes.ok) setTaxSummary(await taxRes.json());
      if (dunRes.ok) setDunningQueue(await dunRes.json());
      if (invRes.ok) setInvoices(await invRes.json());
    } catch (err) {
      console.error('Dashboard fetch failed:', err);
    } finally {
      setDashLoading(false);
    }
  };

  const fetchRefunds = async () => {
    try {
      setRefundLoading(true);
      const res = await fetch(`${API_BASE_URL}/refunds`);
      if (res.ok) setRefunds(await res.json());
    } catch (err) {
      console.error('Failed to fetch refunds:', err);
    } finally {
      setRefundLoading(false);
    }
  };

  const handleIssueRefund = async (e) => {
    e.preventDefault();
    setRefundError('');
    setRefundMsg('');
    try {
      const res = await fetch(`${API_BASE_URL}/refunds/process`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(refundForm)
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || 'Refund failed');
      setIsRefundModalOpen(false);
      setRefundMsg(data.message);
      fetchRefunds();
      fetchInvoices();
    } catch (err) {
      setRefundError(err.message);
    }
  };

  const fetchCustomers = async () => {
    try {
      setCustLoading(true);
      const res = await fetch(`${API_BASE_URL}/customers`);
      if (res.ok) setCustomers(await res.json());
    } catch (err) {
      console.error('Failed to fetch customers:', err);
    } finally {
      setCustLoading(false);
    }
  };

  const handleCreateCustomer = async (e) => {
    e.preventDefault();
    setCustFormError('');
    try {
      const res = await fetch(`${API_BASE_URL}/customers`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(custForm)
      });
      const data = await res.json();
      if (!res.ok) throw new Error(typeof data.detail === 'string' ? data.detail : JSON.stringify(data.detail));
      setIsCustModalOpen(false);
      setCustForm({ name: '', email: '', company_name: '', country: 'US', currency: 'USD' });
      fetchCustomers();
    } catch (err) {
      setCustFormError(err.message);
    }
  };

  const handleCreatePlan = async (e) => {
    e.preventDefault();
    setPlanFormError('');
    try {
      const res = await fetch(`${API_BASE_URL}/plans`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...planForm,
          price: parseFloat(planForm.price),
          trial_days: parseInt(planForm.trial_days) || 0,
          code: planForm.code || undefined
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(typeof data.detail === 'string' ? data.detail : JSON.stringify(data.detail));
      setIsPlanModalOpen(false);
      setPlanForm({ name: '', code: '', price: '', billing_interval: 'monthly', trial_days: '14', description: '' });
      fetchSubscriptionsAndPlans();
    } catch (err) {
      setPlanFormError(err.message);
    }
  };

  const handleTogglePlanArchive = async (plan) => {
    try {
      const url = plan.is_active
        ? `${API_BASE_URL}/plans/${plan.id}/archive`
        : `${API_BASE_URL}/plans/${plan.id}`;
      const res = await fetch(url, {
        method: plan.is_active ? 'PATCH' : 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: plan.is_active ? undefined : JSON.stringify({ is_active: true })
      });
      if (res.ok) fetchSubscriptionsAndPlans();
    } catch (err) {
      console.error('Toggle plan status failed:', err);
    }
  };

  const handleCreateSubscription = async (e) => {
    e.preventDefault();
    setNewSubError('');
    try {
      const res = await fetch(`${API_BASE_URL}/subscriptions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newSubForm)
      });
      const data = await res.json();
      if (!res.ok) throw new Error(typeof data.detail === 'string' ? data.detail : JSON.stringify(data.detail));
      setIsCreateSubModalOpen(false);
      setNewSubForm({ customer_id: '', plan_id: '', start_with_trial: true });
      setSubActionMsg('Subscription created successfully!');
      fetchSubscriptionsAndPlans();
    } catch (err) {
      setNewSubError(err.message);
    }
  };

  const handleSubLifecycleAction = async (subId, action) => {
    try {
      setSubActionMsg('');
      const body = action === 'cancel' ? JSON.stringify({ timing: 'immediate', reason: 'Cancelled from UI' }) : undefined;
      const res = await fetch(`${API_BASE_URL}/subscriptions/${subId}/${action}`, {
        method: 'POST',
        headers: body ? { 'Content-Type': 'application/json' } : undefined,
        body
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || `Failed to ${action} subscription`);
      setSubActionMsg(`Subscription ${action}d successfully (status: ${data.status}).`);
      fetchSubscriptionsAndPlans();
    } catch (err) {
      setSubActionMsg(`Error: ${err.message}`);
    }
  };

  const fetchBillingCycles = async (subId) => {
    try {
      setSelectedSubCyclesId(subId);
      const res = await fetch(`${API_BASE_URL}/billing-cycles/subscription/${subId}`);
      if (res.ok) setBillingCycles(await res.json());
    } catch (err) {
      console.error('Failed to fetch billing cycles:', err);
    }
  };

  const handleGenerateBillingCycle = async (subId) => {
    try {
      const res = await fetch(`${API_BASE_URL}/billing-cycles/generate/${subId}`, { method: 'POST' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || 'Failed to generate billing cycle');
      setSubActionMsg(`Billing cycle #${data.cycle_index} generated!`);
      fetchBillingCycles(subId);
    } catch (err) {
      setSubActionMsg(`Error: ${err.message}`);
    }
  };

  const fetchAuditLogs = async () => {
    try {
      setAuditLoading(true);
      const params = new URLSearchParams();
      if (auditEntityFilter) params.append('entity_type', auditEntityFilter);
      if (auditCustomerFilter) params.append('customer_id', auditCustomerFilter);
      if (auditActionFilter.trim()) params.append('action', auditActionFilter.trim());
      if (auditStartDate) params.append('start_date', auditStartDate);
      if (auditEndDate) params.append('end_date', auditEndDate);
      const res = await fetch(`${API_BASE_URL}/audit-logs?${params.toString()}`);
      if (res.ok) setAuditLogs(await res.json());
    } catch (err) {
      console.error('Failed to fetch audit logs:', err);
    } finally {
      setAuditLoading(false);
    }
  };

  const fetchCustomerTimeline = async (customerId) => {
    try {
      setCustTimelineLoading(true);
      setSelectedCustomerHistory(null);
      setSelectedCustomerSummary(null);
      const [histRes, sumRes] = await Promise.all([
        fetch(`${API_BASE_URL}/customers/${customerId}/billing-history`),
        fetch(`${API_BASE_URL}/customers/${customerId}/activity-summary`),
      ]);
      if (histRes.ok) setSelectedCustomerHistory(await histRes.json());
      if (sumRes.ok) setSelectedCustomerSummary(await sumRes.json());
    } catch (err) {
      console.error('Failed to load customer timeline:', err);
    } finally {
      setCustTimelineLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#06060C] flex flex-col font-sans text-slate-100 relative overflow-x-clip">
      {/* Scroll-driven Three.js WebGL 3D Environment */}
      <BillFlow3DScene subtle={Boolean(user)} theme={theme} />
      {user && <ScrollProgressBar />}

      {/* 1. MODERN HORIZONTAL TOP NAVBAR */}
      <header className="bg-[#0B0B15]/80 backdrop-blur-xl border-b border-white/[0.08] px-4 sm:px-6 h-16 flex items-center justify-between sticky top-0 z-30">
        <div className="flex items-center space-x-3">
          {user && (
            <button
              onClick={() => setMobileNavOpen(!mobileNavOpen)}
              className="lg:hidden p-2 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition"
              aria-label="Toggle Menu"
            >
              {mobileNavOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          )}
          <div className="w-9 h-9 bg-gradient-to-br from-violet-600 via-purple-600 to-teal-500 text-white rounded-xl flex items-center justify-center font-bold text-sm shadow-lg shadow-violet-600/30 animate-gradient-x">
            BF
          </div>
          <div>
            <h1 className="text-base font-bold text-white leading-tight tracking-tight">
              BillFlow
            </h1>
            <p className="text-[11px] text-slate-400 hidden sm:block">
              Recurring Revenue &amp; Billing
            </p>
          </div>
        </div>

        {/* Horizontal Top Navigation Tabs (Desktop) */}
        {user && (
          <nav className="hidden md:flex items-center space-x-1 h-full">
            {[
              { id: 'dashboard', label: 'Dashboard' },
              { id: 'subscriptions', label: 'Subscriptions' },
              { id: 'invoices', label: 'Invoices' },
              { id: 'payments', label: 'Payments' },
              { id: 'plans', label: 'Plans' },
              { id: 'refunds', label: 'Refunds' },
              { id: 'analytics', label: 'Analytics' },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => scrollToSection(tab.id)}
                className={`h-full px-3.5 text-xs font-semibold border-b-2 transition-all ${
                  navSection === tab.id
                    ? 'border-teal-400 text-white'
                    : 'border-transparent text-slate-400 hover:text-slate-100'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </nav>
        )}

        <div className="flex items-center space-x-2.5">
          <button
            type="button"
            onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
            aria-label="Toggle color theme"
            className="inline-flex items-center space-x-1.5 px-3 py-1.5 bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 text-slate-200 text-xs font-semibold rounded-xl transition"
          >
            {theme === 'dark' ? <Sun className="w-3.5 h-3.5 text-amber-300" /> : <Moon className="w-3.5 h-3.5 text-violet-600" />}
            <span className="hidden sm:inline">{theme === 'dark' ? 'Light' : 'Dark'}</span>
          </button>

          {user && (
            <>
              <div className="hidden sm:flex items-center space-x-2 bg-white/[0.05] px-3 py-1.5 rounded-full border border-white/10">
                <span className="w-5 h-5 rounded-full bg-gradient-to-br from-violet-500 to-teal-400 text-white text-[10px] font-bold flex items-center justify-center uppercase">
                  {(user.name || user.email || 'U').slice(0, 2)}
                </span>
                <span className="text-xs text-slate-200 font-medium">{user.email}</span>
              </div>
              <button
                onClick={handleSignOut}
                className="inline-flex items-center space-x-1.5 px-3 py-1.5 bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 text-slate-200 text-xs font-semibold rounded-xl transition"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Sign Out</span>
              </button>
            </>
          )}
        </div>
      </header>

      {/* 2. BODY CONTENT */}
      {user ? (
        <div className="flex flex-1 relative z-10">
          {/* SLEEK STICKY LEFT SIDEBAR */}
          <aside
            className={`${
              mobileNavOpen ? 'fixed inset-y-0 left-0 top-16 z-20 flex' : 'hidden'
            } lg:flex lg:sticky lg:top-16 lg:h-[calc(100vh-4rem)] lg:overflow-y-auto w-60 bg-[#0B0B15]/80 backdrop-blur-xl border-r border-white/[0.08] p-4 flex-col justify-between flex-shrink-0`}
          >
            <div className="space-y-1">
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500 px-3 py-2">
                Workspace
              </div>

              {[
                { id: 'dashboard', label: 'Admin Dashboard', Icon: LayoutDashboard },
                { id: 'subscriptions', label: 'Subscriptions', Icon: Repeat },
                { id: 'invoices', label: 'Invoices', Icon: FileText },
                { id: 'payments', label: 'Payments', Icon: CreditCard },
                { id: 'dunning', label: 'Dunning & Retries', Icon: RefreshCw },
                { id: 'plans', label: 'Plans', Icon: Package },
                { id: 'customers', label: 'Customers', Icon: Users },
                { id: 'refunds', label: 'Refunds', Icon: RotateCcw },
                { id: 'analytics', label: 'Analytics', Icon: TrendingUp },
                { id: 'audit', label: 'Audit Logs', Icon: ShieldCheck },
                { id: 'profile', label: 'Profile', Icon: UserIcon },
              ].map(({ id, label, Icon }) => (
                <button
                  key={id}
                  onClick={() => scrollToSection(id)}
                  className={`w-full flex items-center space-x-3 px-3 py-2 rounded-xl text-sm transition-all text-left ${
                    navSection === id
                      ? 'bg-gradient-to-r from-violet-600/25 to-teal-500/10 text-white font-semibold border border-violet-500/30 shadow-sm shadow-violet-950/40'
                      : 'text-slate-400 font-medium hover:text-slate-100 hover:bg-white/[0.05] border border-transparent'
                  }`}
                >
                  <Icon className={`w-4 h-4 flex-shrink-0 ${navSection === id ? 'text-teal-300' : ''}`} />
                  <span>{label}</span>
                </button>
              ))}
            </div>

            <div className="pt-4 mt-4 border-t border-white/[0.08] px-3">
              <div className="flex items-center space-x-2 text-[11px] text-slate-400 font-medium">
                <span className="w-2 h-2 rounded-full bg-teal-400 animate-pulse shadow-sm shadow-teal-400/80"></span>
                <span>All Systems Operational</span>
              </div>
            </div>
          </aside>

          {/* CONTINUOUS 3D SCROLLING WORKSPACE */}
          <main className="flex-1 px-5 sm:px-6 lg:px-10 max-w-7xl mx-auto w-full">
            <Scroll3DSection id="dashboard" onActive={setNavSection}>
              {/* ADMIN DASHBOARD */}
              <div className="space-y-6">
                <SectionHeader
                  title="Admin Dashboard"
                  description="Subscription health, recurring revenue, failed payment queue, and recent invoices."
                  actions={
                    <button
                      onClick={fetchDashboard}
                      disabled={dashLoading}
                      className="inline-flex items-center space-x-2 px-4 py-2 bg-gradient-to-r from-violet-600 to-purple-600 hover:from-violet-500 hover:to-purple-500 text-white text-xs font-semibold rounded-xl shadow-lg shadow-violet-600/25 transition disabled:opacity-50"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${dashLoading ? 'animate-spin' : ''}`} />
                      <span>{dashLoading ? 'Refreshing...' : 'Refresh'}</span>
                    </button>
                  }
                />

                {dashLoading && !dashSummary ? (
                  <SurfaceCard className="p-12 text-center text-slate-400 text-sm">Loading dashboard metrics...</SurfaceCard>
                ) : dashSummary ? (
                  <>
                    {/* 4 KPI Summary Cards with Animated Counters & 3D Tilt */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                      <KpiCard
                        index={0}
                        title="Active Subscriptions"
                        rawNumber={dashSummary.active_subscriptions}
                        subtitle={`${dashSummary.trial_subscriptions} in trial · ${dashSummary.total_subscriptions} total`}
                        icon={Repeat}
                        iconBg="bg-violet-500/15 border border-violet-400/20"
                        iconColor="text-violet-300"
                      />
                      <KpiCard
                        index={1}
                        title="Monthly Recurring Revenue"
                        rawNumber={parseFloat(dashSummary.mrr)}
                        prefix="$"
                        decimals={2}
                        subtitle={`${dashSummary.churn_rate_percent}% churn · ${dashSummary.trial_conversion_rate_percent}% trial conv.`}
                        icon={TrendingUp}
                        iconBg="bg-teal-500/15 border border-teal-400/20"
                        iconColor="text-teal-300"
                        accentText="text-teal-300"
                      />
                      <KpiCard
                        index={2}
                        title="Total Revenue Billed"
                        rawNumber={parseFloat(taxSummary?.total_subtotal || 0)}
                        prefix="$"
                        decimals={2}
                        subtitle={`$${parseFloat(taxSummary?.total_tax_collected || 0).toFixed(2)} tax across ${taxSummary?.total_invoices || 0} invoices`}
                        icon={DollarSign}
                        iconBg="bg-purple-500/15 border border-purple-400/20"
                        iconColor="text-purple-300"
                      />
                      <KpiCard
                        index={3}
                        title="Failed Payments Queue"
                        rawNumber={dunningQueue.length}
                        subtitle={`${dashSummary.past_due_subscriptions} past-due subscriptions`}
                        icon={AlertTriangle}
                        iconBg="bg-rose-500/15 border border-rose-400/20"
                        iconColor="text-rose-300"
                        accentText={dunningQueue.length > 0 ? 'text-rose-400' : 'text-white'}
                      />
                    </div>

                    {/* Revenue by Plan Chart (Left 2 cols) + Failed Payment Queue Panel (Right 1 col) */}
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
                      <SurfaceCard className="lg:col-span-2 p-5 sm:p-6">
                        <div className="flex items-center justify-between mb-4">
                          <div>
                            <h3 className="text-sm font-bold text-white">Revenue by Plan</h3>
                            <p className="text-xs text-slate-400">Monthly recurring revenue breakdown across plans</p>
                          </div>
                          <span className="text-xs font-mono font-semibold text-teal-300 bg-teal-500/10 border border-teal-400/20 px-2.5 py-1 rounded-full">
                            MRR: ${parseFloat(dashSummary.mrr).toFixed(2)}
                          </span>
                        </div>
                        <div className="h-64">
                          <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={dashRevByPlan} barSize={40}>
                              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(255,255,255,0.06)" />
                              <XAxis dataKey="plan" tick={{ fontSize: 11, fill: '#94A3B8' }} axisLine={false} tickLine={false} />
                              <YAxis tick={{ fontSize: 11, fill: '#94A3B8' }} axisLine={false} tickLine={false} tickFormatter={(v) => `$${v}`} />
                              <Tooltip
                                cursor={{ fill: 'rgba(139, 92, 246, 0.08)' }}
                                contentStyle={{ backgroundColor: '#121122', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.12)', fontSize: '12px', color: '#F8FAFC' }}
                                itemStyle={{ color: '#E2E8F0' }}
                                labelStyle={{ color: '#F8FAFC', fontWeight: 600 }}
                                formatter={(val) => [`$${parseFloat(val).toFixed(2)}`, 'Monthly Revenue']}
                              />
                              <Bar dataKey="revenue" radius={[8, 8, 0, 0]} animationDuration={800}>
                                {dashRevByPlan.map((_, idx) => (
                                  <Cell key={idx} fill={PLAN_BAR_COLORS[idx % PLAN_BAR_COLORS.length]} />
                                ))}
                              </Bar>
                            </BarChart>
                          </ResponsiveContainer>
                        </div>
                      </SurfaceCard>

                      {/* Right-Side Failed Payment Queue Panel */}
                      <SurfaceCard className="p-5 sm:p-6 flex flex-col justify-between">
                        <div>
                          <div className="flex items-center justify-between mb-4">
                            <div>
                              <h3 className="text-sm font-bold text-white">Failed Payment Queue</h3>
                              <p className="text-xs text-slate-400">Dunning recovery pipeline</p>
                            </div>
                            <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                              dunningQueue.length > 0 ? 'bg-rose-500/15 text-rose-300 border border-rose-400/20' : 'bg-teal-500/15 text-teal-300 border border-teal-400/20'
                            }`}>
                              {dunningQueue.length} failed
                            </span>
                          </div>

                          <div className="space-y-2.5 max-h-56 overflow-y-auto pr-1">
                            {dunningQueue.length === 0 ? (
                              <div className="p-6 text-center bg-white/[0.02] rounded-xl border border-dashed border-white/10 text-xs text-slate-400">
                                No failed payments in queue.
                              </div>
                            ) : (
                              dunningQueue.map((item) => (
                                <div key={item.invoice_id} className="p-3 bg-white/[0.03] hover:bg-white/[0.06] rounded-xl border border-white/[0.08] flex items-center justify-between gap-2 transition">
                                  <div className="min-w-0">
                                    <div className="text-xs font-bold text-white truncate">
                                      {item.customer_name || item.invoice_number}
                                    </div>
                                    <div className="text-[11px] text-slate-400 font-mono">
                                      {item.invoice_number} · Attempt {item.retry_count}/{item.max_retries}
                                    </div>
                                    <div className="text-[11px] font-semibold text-rose-400 mt-0.5">
                                      ${parseFloat(item.amount_due).toFixed(2)} due
                                    </div>
                                  </div>
                                  <button
                                    onClick={() => handleRetryDunningInvoice(item.invoice_id)}
                                    disabled={!item.eligible_for_retry || dunningLoading}
                                    className="px-2.5 py-1.5 bg-violet-500/15 hover:bg-violet-600 text-violet-200 hover:text-white border border-violet-400/30 rounded-lg text-[11px] font-semibold transition flex-shrink-0 disabled:opacity-40"
                                  >
                                    Retry
                                  </button>
                                </div>
                              ))
                            )}
                          </div>
                        </div>

                        <button
                          onClick={() => scrollToSection('dunning')}
                          className="mt-4 w-full py-2 text-xs font-semibold text-teal-300 hover:bg-teal-500/10 rounded-xl transition border border-teal-400/20"
                        >
                          Open Dunning &amp; Retries →
                        </button>
                      </SurfaceCard>
                    </div>

                    {/* Recent Invoices Table */}
                    <SurfaceCard className="overflow-hidden">
                      <div className="px-5 py-4 border-b border-white/[0.08] flex items-center justify-between">
                        <div>
                          <h3 className="text-sm font-bold text-white">Recent Invoices</h3>
                          <p className="text-xs text-slate-400">Latest billing cycle invoices across active subscriptions</p>
                        </div>
                        <button
                          onClick={() => scrollToSection('invoices')}
                          className="text-xs font-semibold text-teal-300 hover:text-teal-200 transition"
                        >
                          View all →
                        </button>
                      </div>
                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs">
                          <thead className="bg-white/[0.03] text-slate-400 font-semibold uppercase tracking-wider border-b border-white/[0.08]">
                            <tr>
                              <th className="px-5 py-3">Invoice ID</th>
                              <th className="px-5 py-3">Customer</th>
                              <th className="px-5 py-3">Plan</th>
                              <th className="px-5 py-3">Amount</th>
                              <th className="px-5 py-3">Tax</th>
                              <th className="px-5 py-3">Due Date</th>
                              <th className="px-5 py-3">Status</th>
                              <th className="px-5 py-3 text-right">PDF</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-white/[0.06] text-slate-300">
                            {invoices.length === 0 ? (
                              <tr><td colSpan="8" className="px-5 py-8 text-center text-slate-500">No invoices generated yet.</td></tr>
                            ) : (
                              invoices.slice(0, 6).map((inv) => (
                                <tr key={inv.id} className="hover:bg-white/[0.03] transition">
                                  <td className="px-5 py-3 font-mono font-semibold text-violet-300">{inv.invoice_number}</td>
                                  <td className="px-5 py-3 font-medium text-white">{inv.customer_name || 'Customer'}</td>
                                  <td className="px-5 py-3 text-slate-400">{inv.plan_name || 'Standard'}</td>
                                  <td className="px-5 py-3 font-mono font-semibold text-slate-100">${parseFloat(inv.subtotal).toFixed(2)}</td>
                                  <td className="px-5 py-3 font-mono text-slate-400">${parseFloat(inv.tax_amount).toFixed(2)}</td>
                                  <td className="px-5 py-3 text-slate-400">{inv.due_date ? new Date(inv.due_date).toLocaleDateString() : '-'}</td>
                                  <td className="px-5 py-3"><StatusBadge status={inv.status} /></td>
                                  <td className="px-5 py-3 text-right">
                                    <a
                                      href={`${API_BASE_URL}/invoices/${inv.id}/pdf`}
                                      target="_blank"
                                      rel="noreferrer"
                                      className="inline-flex items-center space-x-1 px-2.5 py-1 bg-white/[0.06] hover:bg-violet-500/20 text-slate-200 hover:text-violet-200 border border-white/10 rounded-lg text-[11px] font-semibold transition"
                                    >
                                      <Download className="w-3 h-3" />
                                      <span>PDF</span>
                                    </a>
                                  </td>
                                </tr>
                              ))
                            )}
                          </tbody>
                        </table>
                      </div>
                    </SurfaceCard>

                  </>
                ) : (
                  <SurfaceCard className="p-10 text-center text-slate-400 text-sm">Click Refresh to load dashboard data.</SurfaceCard>
                )}
              </div>
            </Scroll3DSection>

            <Scroll3DSection id="subscriptions" onActive={setNavSection}>
              {/* SUBSCRIPTIONS & PRORATION SECTION (Task 2 + M1 Lifecycle) */}
              <div className="space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                  <div>
                    <h2 className="text-2xl font-bold text-white">Subscription & Proration Engine</h2>
                    <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                      Create subscriptions, manage lifecycle (pause/resume/cancel), view billing cycles, and upgrade/downgrade mid-cycle.
                    </p>
                  </div>
                  <button
                    onClick={() => {
                      setNewSubError('');
                      setNewSubForm({
                        customer_id: customers[0]?.id || '',
                        plan_id: plans.find(p => p.is_active)?.id || '',
                        start_with_trial: true
                      });
                      setIsCreateSubModalOpen(true);
                    }}
                    className="inline-flex items-center space-x-2 px-4 py-2.5 bg-gradient-to-r from-violet-600 to-purple-600 hover:from-violet-500 hover:to-purple-500 text-white text-xs font-semibold rounded-xl shadow-sm transition"
                  >
                    <span>+</span>
                    <span>New Subscription</span>
                  </button>
                </div>

                {subActionMsg && (
                  <div className="p-3 bg-violet-500/15 text-indigo-800 text-xs rounded-xl border border-violet-400/25 font-medium">
                    {subActionMsg}
                  </div>
                )}

                {/* Subscriptions Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  {subsLoading ? (
                    <div className="col-span-2 p-8 text-center text-slate-400 bg-[#11101E]/85 backdrop-blur-xl rounded-2xl border border-white/[0.08]">
                      Loading subscriptions...
                    </div>
                  ) : subscriptions.length === 0 ? (
                    <div className="col-span-2 p-8 text-center text-slate-400 bg-[#11101E]/85 backdrop-blur-xl rounded-2xl border border-white/[0.08]">
                      No subscriptions found.
                    </div>
                  ) : (
                    subscriptions.map((s) => {
                      const custName = s.customer ? s.customer.name : `Customer ${s.customer_id.substring(0, 6)}`;
                      const planName = s.plan ? s.plan.name : 'Current Plan';
                      const planPrice = s.plan ? parseFloat(s.plan.price).toFixed(2) : '0.00';
                      const interval = s.plan ? s.plan.billing_interval : 'month';

                      return (
                        <div key={s.id} className="bg-[#11101E]/85 backdrop-blur-xl p-6 rounded-2xl border border-white/[0.08] shadow-sm space-y-4">
                          <div className="flex justify-between items-start">
                            <div>
                              <span className="text-[11px] font-semibold text-violet-400 bg-violet-500/15 px-2.5 py-1 rounded-full uppercase tracking-wider">
                                Sub #{s.id.substring(0, 8)}
                              </span>
                              <h3 className="font-bold text-white text-base mt-2">{custName}</h3>
                              <p className="text-xs text-slate-500">
                                Renewal: {new Date(s.end_date).toLocaleDateString()}
                              </p>
                            </div>
                            <div className="text-right">
                              <div className="text-lg font-mono font-extrabold text-white">${planPrice}</div>
                              <div className="text-[10px] text-slate-400 uppercase">per {interval}</div>
                            </div>
                          </div>

                          <div className="p-3 bg-white/[0.03] rounded-xl flex justify-between items-center text-xs">
                            <span className="text-slate-500 font-medium">Current Plan &amp; Status:</span>
                            <div className="flex items-center space-x-2">
                              <span className="font-bold text-violet-300">{planName}</span>
                              <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                                s.status === 'active' ? 'bg-emerald-100 text-teal-300' :
                                s.status === 'trial' ? 'bg-indigo-100 text-violet-300' :
                                s.status === 'past_due' ? 'bg-amber-100 text-amber-300' :
                                s.status === 'paused' ? 'bg-white/10 text-slate-200' :
                                'bg-rose-100 text-rose-300'
                              }`}>{s.status}</span>
                            </div>
                          </div>

                          <div className="flex flex-wrap justify-between items-center gap-2 pt-2">
                            <div className="flex items-center space-x-2">
                              <button
                                onClick={() => fetchPlanHistory(s.id)}
                                className="text-xs text-slate-500 hover:text-slate-200 font-semibold underline"
                              >
                                History
                              </button>
                              <button
                                onClick={() => fetchBillingCycles(s.id)}
                                className="text-xs text-violet-400 hover:text-indigo-800 font-semibold underline"
                              >
                                Cycles
                              </button>
                              {s.status === 'active' && (
                                <button
                                  onClick={() => handleSubLifecycleAction(s.id, 'pause')}
                                  className="px-2 py-1 bg-amber-500/15 hover:bg-amber-100 text-amber-300 rounded-lg text-[11px] font-semibold"
                                >
                                  Pause
                                </button>
                              )}
                              {s.status === 'paused' && (
                                <button
                                  onClick={() => handleSubLifecycleAction(s.id, 'resume')}
                                  className="px-2 py-1 bg-teal-500/15 hover:bg-emerald-100 text-teal-300 rounded-lg text-[11px] font-semibold"
                                >
                                  Resume
                                </button>
                              )}
                              {s.status !== 'cancelled' && (
                                <button
                                  onClick={() => handleSubLifecycleAction(s.id, 'cancel')}
                                  className="px-2 py-1 bg-rose-500/15 hover:bg-rose-100 text-rose-300 rounded-lg text-[11px] font-semibold"
                                >
                                  Cancel
                                </button>
                              )}
                            </div>
                            <button
                              onClick={() => openPlanChangeModal(s)}
                              disabled={s.status === 'cancelled'}
                              className="px-4 py-2 bg-gradient-to-r from-violet-600 to-purple-600 hover:from-violet-500 hover:to-purple-500 text-white rounded-xl text-xs font-semibold shadow-sm transition disabled:opacity-40"
                            >
                              Upgrade / Change Plan
                            </button>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>

                {/* Previous Plan Changes Timeline */}
                <div className="bg-[#11101E]/85 backdrop-blur-xl p-6 rounded-2xl border border-white/[0.08] shadow-sm space-y-4">
                  <div className="flex items-center justify-between border-b border-white/[0.06] pb-3">
                    <h3 className="font-bold text-white text-sm md:text-base flex items-center space-x-2">
                      <span>📜</span>
                      <span>Previous Plan Changes</span>
                    </h3>
                    <span className="text-xs text-slate-400">Audit-backed history</span>
                  </div>

                  <div className="space-y-3">
                    {planHistory.length === 0 ? (
                      <p className="text-xs text-slate-400 py-3">
                        No previous plan changes recorded for this subscription. Try upgrading a plan above!
                      </p>
                    ) : (
                      planHistory.map((item, idx) => {
                        const adj = parseFloat(item.net_adjustment || 0);
                        const adjClass = adj >= 0 ? 'text-violet-300 bg-violet-500/15' : 'text-teal-300 bg-teal-500/15';

                        return (
                          <div
                            key={idx}
                            className="p-3 bg-white/[0.03] rounded-xl border border-white/[0.08] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-xs"
                          >
                            <div className="flex items-center space-x-3">
                              <span className="w-2.5 h-2.5 rounded-full bg-indigo-600"></span>
                              <div>
                                <span className="font-bold text-slate-100">
                                  {item.from_plan} → {item.to_plan}
                                </span>
                                <span className="text-slate-400 text-[11px] ml-2">
                                  {item.date ? new Date(item.date).toLocaleDateString() : '-'}
                                </span>
                              </div>
                            </div>
                            <div className="flex items-center space-x-3">
                              <span className={`font-mono font-bold px-2.5 py-1 rounded-lg ${adjClass}`}>
                                Adjustment: ${adj.toFixed(2)}
                              </span>
                              {item.invoice_number && (
                                <span className="text-[10px] font-mono text-slate-400">
                                  ({item.invoice_number})
                                </span>
                              )}
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>

                {/* Billing Cycles Panel */}
                {selectedSubCyclesId && (
                  <div className="bg-[#11101E]/85 backdrop-blur-xl p-6 rounded-2xl border border-white/[0.08] shadow-sm space-y-4">
                    <div className="flex items-center justify-between border-b border-white/[0.06] pb-3">
                      <h3 className="font-bold text-white text-sm md:text-base">
                        🔁 Billing Cycles (Sub #{selectedSubCyclesId.substring(0, 8)})
                      </h3>
                      <button
                        onClick={() => handleGenerateBillingCycle(selectedSubCyclesId)}
                        className="px-3 py-1.5 bg-gradient-to-r from-violet-600 to-purple-600 hover:from-violet-500 hover:to-purple-500 text-white rounded-lg text-xs font-semibold transition"
                      >
                        + Generate Cycle
                      </button>
                    </div>
                    {billingCycles.length === 0 ? (
                      <p className="text-xs text-slate-400">No billing cycles recorded yet.</p>
                    ) : (
                      <div className="space-y-2">
                        {billingCycles.map((bc) => (
                          <div key={bc.id} className="p-3 bg-white/[0.03] rounded-xl border border-white/[0.08] flex justify-between items-center text-xs">
                            <div>
                              <span className="font-bold text-slate-100">Cycle #{bc.cycle_index}</span>
                              <span className="text-slate-500 ml-2">
                                {new Date(bc.cycle_start_date).toLocaleDateString()} → {new Date(bc.cycle_end_date).toLocaleDateString()}
                              </span>
                            </div>
                            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase bg-indigo-100 text-violet-300">
                              {bc.status}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </Scroll3DSection>

            <Scroll3DSection id="invoices" onActive={setNavSection}>
              {/* INVOICES SECTION (Task 1) */}
              <div className="space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                  <div>
                    <h2 className="text-2xl font-bold text-white">Invoices & Billing</h2>
                    <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                      Itemized invoices generated per billing cycle with automated tax and PDF generation.
                    </p>
                  </div>
                  <button
                    onClick={openGenerateModal}
                    className="inline-flex items-center space-x-2 px-4 py-2.5 bg-gradient-to-r from-violet-600 to-purple-600 hover:from-violet-500 hover:to-purple-500 text-white text-xs font-semibold rounded-xl shadow-sm transition"
                  >
                    <span>+</span>
                    <span>Generate Invoice</span>
                  </button>
                </div>

                {/* Filter Bar */}
                <div className="bg-[#11101E]/85 backdrop-blur-xl p-4 rounded-2xl border border-white/[0.08] shadow-sm grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-300 uppercase mb-1">Search</label>
                    <input
                      type="text"
                      value={searchFilter}
                      onChange={(e) => setSearchFilter(e.target.value)}
                      placeholder="Invoice # or customer..."
                      className="w-full px-3 py-2 text-xs rounded-xl border border-white/15 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-300 uppercase mb-1">Status</label>
                    <select
                      value={statusFilter}
                      onChange={(e) => setStatusFilter(e.target.value)}
                      className="w-full px-3 py-2 text-xs rounded-xl border border-white/15 focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-[#11101E]"
                    >
                      <option value="">All Statuses</option>
                      <option value="unpaid">Unpaid</option>
                      <option value="paid">Paid</option>
                      <option value="draft">Draft</option>
                      <option value="void">Void</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-300 uppercase mb-1">Start Date</label>
                    <input
                      type="date"
                      value={startDateFilter}
                      onChange={(e) => setStartDateFilter(e.target.value)}
                      className="w-full px-3 py-2 text-xs rounded-xl border border-white/15 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-300 uppercase mb-1">End Date</label>
                    <input
                      type="date"
                      value={endDateFilter}
                      onChange={(e) => setEndDateFilter(e.target.value)}
                      className="w-full px-3 py-2 text-xs rounded-xl border border-white/15 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>
                </div>

                {/* Invoices Table */}
                <div className="bg-[#11101E]/85 backdrop-blur-xl rounded-2xl border border-white/[0.08] shadow-sm overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-white/[0.03] text-slate-300 font-semibold uppercase tracking-wider border-b border-white/[0.08]">
                        <tr>
                          <th className="px-4 py-3.5">Invoice #</th>
                          <th className="px-4 py-3.5">Customer</th>
                          <th className="px-4 py-3.5">Plan</th>
                          <th className="px-4 py-3.5">Issue Date</th>
                          <th className="px-4 py-3.5">Subtotal</th>
                          <th className="px-4 py-3.5">Tax</th>
                          <th className="px-4 py-3.5">Total</th>
                          <th className="px-4 py-3.5">Status</th>
                          <th className="px-4 py-3.5 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/[0.06] text-slate-200">
                        {invLoading ? (
                          <tr>
                            <td colSpan="9" className="px-4 py-8 text-center text-slate-400">Loading invoices...</td>
                          </tr>
                        ) : invoices.length === 0 ? (
                          <tr>
                            <td colSpan="9" className="px-4 py-8 text-center text-slate-400">No invoices found.</td>
                          </tr>
                        ) : (
                          invoices.map((inv) => {
                            const isPaid = (inv.status || '').toLowerCase() === 'paid';
                            const badgeColor = isPaid ? 'bg-emerald-100 text-teal-300' : 'bg-amber-100 text-amber-300';

                            return (
                              <tr key={inv.id} className="hover:bg-white/[0.04] transition">
                                <td className="px-4 py-3 font-mono font-bold text-white">{inv.invoice_number}</td>
                                <td className="px-4 py-3 font-medium text-slate-100">{inv.customer_name || 'Customer'}</td>
                                <td className="px-4 py-3 text-slate-300">{inv.plan_name || 'Standard Plan'}</td>
                                <td className="px-4 py-3 text-slate-500">{inv.invoice_date ? new Date(inv.invoice_date).toLocaleDateString() : '-'}</td>
                                <td className="px-4 py-3 font-mono">${parseFloat(inv.subtotal).toFixed(2)}</td>
                                <td className="px-4 py-3 font-mono text-slate-500">${parseFloat(inv.tax_amount).toFixed(2)}</td>
                                <td className="px-4 py-3 font-mono font-bold text-white">${parseFloat(inv.total_amount).toFixed(2)}</td>
                                <td className="px-4 py-3">
                                  <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${badgeColor}`}>
                                    {inv.status}
                                  </span>
                                </td>
                                <td className="px-4 py-3 text-right space-x-1.5 whitespace-nowrap">
                                  <button
                                    onClick={() => setSelectedInvoice(inv)}
                                    className="px-2.5 py-1 bg-white/[0.06] hover:bg-white/10 text-slate-200 rounded-lg text-xs font-semibold transition"
                                  >
                                    View
                                  </button>
                                  <a
                                    href={`${API_BASE_URL}/invoices/${inv.id}/pdf`}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="px-2.5 py-1 bg-violet-500/15 hover:bg-indigo-100 text-violet-300 rounded-lg text-xs font-semibold transition inline-block"
                                  >
                                    PDF ⬇
                                  </a>
                                  {(inv.status || '').toLowerCase() === 'unpaid' && (
                                    <button
                                      onClick={() => { openProcessPaymentModal(inv); scrollToSection('payments'); }}
                                      className="px-2.5 py-1 bg-teal-500/15 hover:bg-emerald-100 text-teal-300 rounded-lg text-xs font-semibold transition"
                                    >
                                      💳 Pay
                                    </button>
                                  )}
                                </td>
                              </tr>
                            );
                          })
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </Scroll3DSection>

            <Scroll3DSection id="payments" onActive={setNavSection}>
              {/* PAYMENTS & WEBHOOKS SECTION (Task 3) */}
              <div className="space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                  <div>
                    <h2 className="text-2xl font-bold text-white">Payment Gateway & Webhooks</h2>
                    <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                      Mock payment processor: 80% success / 20% failure simulation with webhook-driven invoice &amp; subscription updates.
                    </p>
                  </div>
                  <button
                    onClick={() => openProcessPaymentModal()}
                    className="inline-flex items-center space-x-2 px-4 py-2.5 bg-gradient-to-r from-teal-600 to-emerald-600 hover:from-teal-500 hover:to-emerald-500 text-white text-xs font-semibold rounded-xl shadow-sm transition"
                  >
                    <span>💳</span>
                    <span>Process Payment</span>
                  </button>
                </div>

                {/* Status Filter Bar */}
                <div className="bg-[#11101E]/85 backdrop-blur-xl p-4 rounded-2xl border border-white/[0.08] shadow-sm flex flex-col sm:flex-row sm:items-center gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-300 uppercase mb-1">Filter by Status</label>
                    <select
                      value={payStatusFilter}
                      onChange={(e) => { setPayStatusFilter(e.target.value); fetchPayments(); }}
                      className="w-full sm:w-48 px-3 py-2 text-xs rounded-xl border border-white/15 focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-[#11101E]"
                    >
                      <option value="">All Statuses</option>
                      <option value="success">Success</option>
                      <option value="failed">Failed</option>
                      <option value="refunded">Refunded</option>
                    </select>
                  </div>
                  <div className="mt-4 sm:mt-5">
                    <button
                      onClick={fetchPayments}
                      className="px-4 py-2 bg-white/[0.06] hover:bg-white/10 text-slate-200 text-xs font-semibold rounded-xl transition"
                    >
                      🔄 Refresh
                    </button>
                  </div>
                </div>

                {/* Payment Dashboard Table */}
                <div className="bg-[#11101E]/85 backdrop-blur-xl rounded-2xl border border-white/[0.08] shadow-sm overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-white/[0.03] text-slate-300 font-semibold uppercase tracking-wider border-b border-white/[0.08]">
                        <tr>
                          <th className="px-4 py-3.5">Transaction ID</th>
                          <th className="px-4 py-3.5">Invoice #</th>
                          <th className="px-4 py-3.5">Amount</th>
                          <th className="px-4 py-3.5">Status</th>
                          <th className="px-4 py-3.5">Date</th>
                          <th className="px-4 py-3.5 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/[0.06] text-slate-200">
                        {payLoading ? (
                          <tr>
                            <td colSpan="6" className="px-4 py-8 text-center text-slate-400">Loading payments...</td>
                          </tr>
                        ) : payments.length === 0 ? (
                          <tr>
                            <td colSpan="6" className="px-4 py-8 text-center text-slate-400">
                              No payment transactions found. Use "Process Payment" to simulate one.
                            </td>
                          </tr>
                        ) : (
                          payments.map((pmt) => {
                            const st = (pmt.status || '').toLowerCase();
                            const badge =
                              st === 'success' ? 'bg-emerald-100 text-teal-300' :
                              st === 'failed' ? 'bg-rose-100 text-rose-300' :
                              st === 'refunded' ? 'bg-amber-100 text-amber-300' :
                              'bg-white/[0.06] text-slate-300';
                            return (
                              <tr key={pmt.id} className="hover:bg-white/[0.04] transition">
                                <td className="px-4 py-3 font-mono font-bold text-white text-[11px]">{pmt.payment_reference || pmt.id}</td>
                                <td className="px-4 py-3 font-mono text-slate-200">{pmt.invoice_number || `INV-${pmt.invoice_id}`}</td>
                                <td className="px-4 py-3 font-mono font-bold text-white">₹{parseFloat(pmt.amount).toFixed(2)}</td>
                                <td className="px-4 py-3">
                                  <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${badge}`}>
                                    {pmt.status}
                                  </span>
                                </td>
                                <td className="px-4 py-3 text-slate-500">{pmt.created_at ? new Date(pmt.created_at).toLocaleDateString() : '-'}</td>
                                <td className="px-4 py-3 text-right">
                                  <button
                                    onClick={() => setSelectedPayment(pmt)}
                                    className="px-2.5 py-1 bg-white/[0.06] hover:bg-white/10 text-slate-200 rounded-lg text-xs font-semibold transition"
                                  >
                                    Details
                                  </button>
                                </td>
                              </tr>
                            );
                          })
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Quick Pay Buttons from pending invoices */}
                {invoices.filter(inv => (inv.status || '').toLowerCase() === 'unpaid').length > 0 && (
                  <div className="bg-[#11101E]/85 backdrop-blur-xl p-5 rounded-2xl border border-white/[0.08] shadow-sm space-y-3">
                    <h3 className="text-sm font-bold text-slate-100">⚡ Quick Pay — Pending Invoices</h3>
                    <div className="space-y-2">
                      {invoices.filter(inv => (inv.status || '').toLowerCase() === 'unpaid').map(inv => (
                        <div key={inv.id} className="flex items-center justify-between p-3 bg-amber-500/15 border border-amber-400/25 rounded-xl text-xs">
                          <div>
                            <span className="font-mono font-bold text-white">{inv.invoice_number}</span>
                            <span className="text-slate-500 ml-2">—  ₹{parseFloat(inv.total_amount).toFixed(2)}</span>
                            <span className="ml-2 text-amber-600 font-semibold">Unpaid</span>
                          </div>
                          <button
                            onClick={() => openProcessPaymentModal(inv)}
                            className="px-3 py-1.5 bg-gradient-to-r from-teal-600 to-emerald-600 hover:from-teal-500 hover:to-emerald-500 text-white rounded-lg text-xs font-semibold transition"
                          >
                            Pay Now
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Workflow Info Card */}
                <div className="bg-[#11101E]/85 backdrop-blur-xl p-5 rounded-2xl border border-white/[0.08] shadow-sm">
                  <h3 className="text-sm font-bold text-slate-100 mb-3">📊 Payment Workflow</h3>
                  <div className="flex flex-col sm:flex-row items-start sm:items-center gap-2 text-xs text-slate-300">
                    {['Invoice Generated','Process Payment','80% Success / 20% Failure','Webhook Sent','Invoice & Subscription Updated'].map((step, idx, arr) => (
                      <React.Fragment key={step}>
                        <span className="px-3 py-1.5 bg-violet-500/15 text-violet-300 rounded-lg font-semibold border border-violet-400/20">{step}</span>
                        {idx < arr.length - 1 && <span className="text-slate-400 font-bold hidden sm:inline">→</span>}
                      </React.Fragment>
                    ))}
                  </div>
                </div>
              </div>
            </Scroll3DSection>

            <Scroll3DSection id="dunning" onActive={setNavSection}>
              {/* DUNNING & RETRIES SECTION (Task 4) */}
              <div className="space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                  <div>
                    <h2 className="text-2xl font-bold text-white">Dunning &amp; Payment Retries</h2>
                    <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                      Automated retry queue for past-due subscriptions (max 3 attempts). Recovers to Active on success or cancels on exhaustion.
                    </p>
                  </div>
                  <div className="flex items-center space-x-2">
                    <select
                      value={dunningForceMode}
                      onChange={(e) => setDunningForceMode(e.target.value)}
                      className="px-3 py-2 text-xs rounded-xl border border-white/15 bg-[#11101E]/85 backdrop-blur-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    >
                      <option value="">🎲 Random (80/20)</option>
                      <option value="success">✅ Force Success</option>
                      <option value="failed">❌ Force Failure</option>
                    </select>
                    <button
                      onClick={handleRunDunningBatch}
                      disabled={dunningLoading || dunningQueue.length === 0}
                      className="inline-flex items-center space-x-2 px-4 py-2.5 bg-gradient-to-r from-violet-600 to-purple-600 hover:from-violet-500 hover:to-purple-500 text-white text-xs font-semibold rounded-xl shadow-sm transition disabled:opacity-50"
                    >
                      <span>⚡</span>
                      <span>Run Dunning Batch</span>
                    </button>
                  </div>
                </div>

                {dunningError && (
                  <div className="p-3 bg-rose-500/15 text-rose-300 text-xs rounded-xl border border-rose-400/25">{dunningError}</div>
                )}
                {dunningFeedback && (
                  <div className={`p-3 text-xs rounded-xl border font-medium ${
                    dunningFeedback.outcome === 'recovered'
                      ? 'bg-teal-500/15 text-teal-200 border-teal-400/25'
                      : 'bg-amber-500/15 text-amber-200 border-amber-400/25'
                  }`}>
                    {dunningFeedback.message}
                  </div>
                )}

                {/* Dunning Queue Table */}
                <div className="bg-[#11101E]/85 backdrop-blur-xl rounded-2xl border border-white/[0.08] shadow-sm overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-white/[0.03] text-slate-300 font-semibold uppercase tracking-wider border-b border-white/[0.08]">
                        <tr>
                          <th className="px-4 py-3.5">Invoice #</th>
                          <th className="px-4 py-3.5">Customer</th>
                          <th className="px-4 py-3.5">Sub Status</th>
                          <th className="px-4 py-3.5">Amount Due</th>
                          <th className="px-4 py-3.5">Retries</th>
                          <th className="px-4 py-3.5 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/[0.06] text-slate-200">
                        {dunningLoading ? (
                          <tr>
                            <td colSpan="6" className="px-4 py-8 text-center text-slate-400">Loading dunning queue...</td>
                          </tr>
                        ) : dunningQueue.length === 0 ? (
                          <tr>
                            <td colSpan="6" className="px-4 py-8 text-center text-slate-400">
                              No past-due invoices in the dunning queue.
                            </td>
                          </tr>
                        ) : (
                          dunningQueue.map((item) => (
                            <tr key={item.invoice_id} className="hover:bg-white/[0.04] transition">
                              <td className="px-4 py-3 font-mono font-bold text-white">{item.invoice_number}</td>
                              <td className="px-4 py-3 font-medium text-slate-100">{item.customer_name || 'Customer'}</td>
                              <td className="px-4 py-3">
                                <span className="px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-rose-100 text-rose-300">
                                  {item.subscription_status || 'unpaid'}
                                </span>
                              </td>
                              <td className="px-4 py-3 font-mono font-bold text-white">₹{parseFloat(item.amount_due).toFixed(2)}</td>
                              <td className="px-4 py-3 font-mono text-slate-300">{item.retry_count} / {item.max_retries}</td>
                              <td className="px-4 py-3 text-right">
                                <button
                                  onClick={() => handleRetryDunningInvoice(item.invoice_id)}
                                  disabled={!item.eligible_for_retry || dunningLoading}
                                  className="px-3 py-1.5 bg-gradient-to-r from-teal-600 to-emerald-600 hover:from-teal-500 hover:to-emerald-500 text-white rounded-lg text-xs font-semibold transition disabled:opacity-50"
                                >
                                  🔄 Retry Payment
                                </button>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Dunning Workflow Card */}
                <div className="bg-[#11101E]/85 backdrop-blur-xl p-5 rounded-2xl border border-white/[0.08] shadow-sm">
                  <h3 className="text-sm font-bold text-slate-100 mb-3">📊 Dunning Lifecycle</h3>
                  <div className="flex flex-col sm:flex-row items-start sm:items-center gap-2 text-xs text-slate-300">
                    {['Payment Failed','Subscription Past Due','Retry Attempt (1-3)','Success → Active / 3 Fails → Cancelled'].map((step, idx, arr) => (
                      <React.Fragment key={step}>
                        <span className="px-3 py-1.5 bg-violet-500/15 text-violet-300 rounded-lg font-semibold border border-violet-400/20">{step}</span>
                        {idx < arr.length - 1 && <span className="text-slate-400 font-bold hidden sm:inline">→</span>}
                      </React.Fragment>
                    ))}
                  </div>
                </div>
              </div>
            </Scroll3DSection>

            <Scroll3DSection id="plans" onActive={setNavSection}>
              {/* PLANS MANAGEMENT SECTION */}
              <div className="space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                  <div>
                    <h2 className="text-2xl font-bold text-white">Subscription Plans</h2>
                    <p className="text-xs sm:text-sm text-slate-500 mt-0.5">Create, manage, and archive recurring billing plans.</p>
                  </div>
                  <button
                    onClick={() => { setPlanFormError(''); setIsPlanModalOpen(true); }}
                    className="inline-flex items-center space-x-2 px-4 py-2.5 bg-gradient-to-r from-violet-600 to-purple-600 hover:from-violet-500 hover:to-purple-500 text-white text-xs font-semibold rounded-xl shadow-sm transition"
                  >
                    <span>+</span>
                    <span>Create Plan</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                  {plans.map((p) => (
                    <div key={p.id} className="bg-[#11101E]/85 backdrop-blur-xl p-6 rounded-2xl border border-white/[0.08] shadow-sm space-y-3">
                      <div className="flex justify-between items-start">
                        <div>
                          <h3 className="font-bold text-white text-base">{p.name}</h3>
                          <p className="text-[11px] font-mono text-slate-400">{p.code || p.id.substring(0, 8)}</p>
                        </div>
                        <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase ${p.is_active ? 'bg-emerald-100 text-teal-300' : 'bg-white/10 text-slate-300'}`}>
                          {p.is_active ? 'Active' : 'Archived'}
                        </span>
                      </div>
                      <div className="text-2xl font-extrabold font-mono text-white">
                        ${parseFloat(p.price).toFixed(2)}
                        <span className="text-xs font-normal text-slate-400"> / {p.billing_interval}</span>
                      </div>
                      <p className="text-xs text-slate-500">{p.description || 'Recurring subscription plan'}</p>
                      <div className="flex justify-between items-center pt-2 border-t border-white/[0.06] text-xs">
                        <span className="text-slate-400">Trial: {p.trial_days} days</span>
                        <button
                          onClick={() => handleTogglePlanArchive(p)}
                          className={`px-3 py-1 rounded-lg font-semibold ${p.is_active ? 'bg-amber-500/15 text-amber-300 hover:bg-amber-100' : 'bg-teal-500/15 text-teal-300 hover:bg-emerald-100'}`}
                        >
                          {p.is_active ? 'Archive' : 'Activate'}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </Scroll3DSection>

            <Scroll3DSection id="customers" onActive={setNavSection}>
              {/* CUSTOMERS MANAGEMENT SECTION */}
              <div className="space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                  <div>
                    <h2 className="text-2xl font-bold text-white">Customers</h2>
                    <p className="text-xs sm:text-sm text-slate-500 mt-0.5">Manage customer accounts, billing currencies, and companies.</p>
                  </div>
                  <button
                    onClick={() => { setCustFormError(''); setIsCustModalOpen(true); }}
                    className="inline-flex items-center space-x-2 px-4 py-2.5 bg-gradient-to-r from-violet-600 to-purple-600 hover:from-violet-500 hover:to-purple-500 text-white text-xs font-semibold rounded-xl shadow-sm transition"
                  >
                    <span>+</span>
                    <span>Add Customer</span>
                  </button>
                </div>

                <div className="bg-[#11101E]/85 backdrop-blur-xl rounded-2xl border border-white/[0.08] shadow-sm overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-white/[0.03] text-slate-300 font-semibold uppercase tracking-wider border-b border-white/[0.08]">
                        <tr>
                          <th className="px-4 py-3.5">Name</th>
                          <th className="px-4 py-3.5">Email</th>
                          <th className="px-4 py-3.5">Company</th>
                          <th className="px-4 py-3.5">Country</th>
                          <th className="px-4 py-3.5">Currency</th>
                          <th className="px-4 py-3.5">Created</th>
                          <th className="px-4 py-3.5 text-right">History</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/[0.06] text-slate-200">
                        {custLoading ? (
                          <tr><td colSpan="7" className="px-4 py-8 text-center text-slate-400">Loading customers...</td></tr>
                        ) : customers.length === 0 ? (
                          <tr><td colSpan="7" className="px-4 py-8 text-center text-slate-400">No customers found.</td></tr>
                        ) : (
                          customers.map((c) => (
                            <tr key={c.id} className="hover:bg-white/[0.04]">
                              <td className="px-4 py-3 font-bold text-white">{c.name}</td>
                              <td className="px-4 py-3 text-slate-300">{c.email}</td>
                              <td className="px-4 py-3 text-slate-500">{c.company_name || '-'}</td>
                              <td className="px-4 py-3">{c.country}</td>
                              <td className="px-4 py-3 font-mono">{c.currency}</td>
                              <td className="px-4 py-3 text-slate-500">{c.created_at ? new Date(c.created_at).toLocaleDateString() : '-'}</td>
                              <td className="px-4 py-3 text-right">
                                <button
                                  onClick={() => fetchCustomerTimeline(c.id)}
                                  className="px-2.5 py-1 bg-violet-500/15 hover:bg-violet-500/25 text-violet-300 border border-violet-400/25 rounded-lg text-[11px] font-semibold transition"
                                >
                                  Timeline
                                </button>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </Scroll3DSection>

            <Scroll3DSection id="audit" onActive={setNavSection}>
              {/* AUDIT LOGS SECTION */}
              <div className="space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                  <div>
                    <h2 className="text-2xl font-bold text-white">Audit Logs</h2>
                    <p className="text-xs sm:text-sm text-slate-500 mt-0.5">Immutable compliance trail across plans, subscriptions, invoices, and payments.</p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      value={auditCustomerFilter}
                      onChange={(e) => setAuditCustomerFilter(e.target.value)}
                      className="px-3 py-2 text-xs rounded-xl border border-white/15 bg-[#11101E] focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    >
                      <option value="">All Customers</option>
                      {customers.map((c) => (
                        <option key={c.id} value={c.id}>{c.name}</option>
                      ))}
                    </select>
                    <select
                      value={auditEntityFilter}
                      onChange={(e) => setAuditEntityFilter(e.target.value)}
                      className="px-3 py-2 text-xs rounded-xl border border-white/15 bg-[#11101E] focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    >
                      <option value="">All Entities</option>
                      <option value="plan">Plan</option>
                      <option value="subscription">Subscription</option>
                      <option value="invoice">Invoice</option>
                      <option value="payment">Payment</option>
                    </select>
                    <input
                      type="text"
                      value={auditActionFilter}
                      onChange={(e) => setAuditActionFilter(e.target.value)}
                      placeholder="Action (e.g. plan_changed)"
                      className="px-3 py-2 text-xs rounded-xl border border-white/15 bg-[#11101E] focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                    <input
                      type="date"
                      value={auditStartDate}
                      onChange={(e) => setAuditStartDate(e.target.value)}
                      className="px-3 py-2 text-xs rounded-xl border border-white/15 bg-[#11101E] focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                    <input
                      type="date"
                      value={auditEndDate}
                      onChange={(e) => setAuditEndDate(e.target.value)}
                      className="px-3 py-2 text-xs rounded-xl border border-white/15 bg-[#11101E] focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>
                </div>

                <div className="bg-[#11101E]/85 backdrop-blur-xl rounded-2xl border border-white/[0.08] shadow-sm overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-white/[0.03] text-slate-300 font-semibold uppercase tracking-wider border-b border-white/[0.08]">
                        <tr>
                          <th className="px-4 py-3.5">Timestamp</th>
                          <th className="px-4 py-3.5">Entity</th>
                          <th className="px-4 py-3.5">Action</th>
                          <th className="px-4 py-3.5">Performed By</th>
                          <th className="px-4 py-3.5">Details</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/[0.06] text-slate-200">
                        {auditLoading ? (
                          <tr><td colSpan="5" className="px-4 py-8 text-center text-slate-400">Loading audit logs...</td></tr>
                        ) : auditLogs.length === 0 ? (
                          <tr><td colSpan="5" className="px-4 py-8 text-center text-slate-400">No audit logs found.</td></tr>
                        ) : (
                          auditLogs.map((log) => (
                            <tr key={log.id} className="hover:bg-white/[0.04]">
                              <td className="px-4 py-3 text-slate-500 whitespace-nowrap">{log.created_at ? new Date(log.created_at).toLocaleString() : '-'}</td>
                              <td className="px-4 py-3 font-semibold uppercase text-[10px] text-violet-300">{log.entity_type}</td>
                              <td className="px-4 py-3 font-mono font-bold text-white">{log.action}</td>
                              <td className="px-4 py-3 text-slate-300">{log.performed_by}</td>
                              <td className="px-4 py-3 font-mono text-[11px] text-slate-500 max-w-xs truncate">
                                {log.new_value ? JSON.stringify(log.new_value) : '-'}
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </Scroll3DSection>

            <Scroll3DSection id="refunds" onActive={setNavSection}>
              {/* REFUNDS SECTION */}
              <div className="space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                  <div>
                    <h2 className="text-2xl font-bold text-white">Refunds &amp; Credits</h2>
                    <p className="text-xs sm:text-sm text-slate-500 mt-0.5">Process full or unused-period prorated refunds for paid invoices.</p>
                  </div>
                  <button
                    onClick={() => {
                      const paidInv = invoices.find((i) => (i.status || '').toLowerCase() === 'paid');
                      setRefundError('');
                      setRefundForm({ invoice_id: paidInv ? paidInv.id : '', reason: 'Customer cancellation refund', prorate_unused: false, cancel_subscription: false });
                      setIsRefundModalOpen(true);
                    }}
                    className="inline-flex items-center space-x-2 px-4 py-2.5 bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold rounded-xl shadow-sm transition"
                  >
                    <span>↩️</span>
                    <span>Issue Refund</span>
                  </button>
                </div>

                {refundMsg && (
                  <div className="p-3 bg-teal-500/15 text-teal-200 text-xs rounded-xl border border-teal-400/25 font-medium">{refundMsg}</div>
                )}

                <div className="bg-[#11101E]/85 backdrop-blur-xl rounded-2xl border border-white/[0.08] shadow-sm overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-white/[0.03] text-slate-300 font-semibold uppercase tracking-wider border-b border-white/[0.08]">
                        <tr>
                          <th className="px-4 py-3.5">Transaction ID</th>
                          <th className="px-4 py-3.5">Invoice #</th>
                          <th className="px-4 py-3.5">Customer</th>
                          <th className="px-4 py-3.5">Amount</th>
                          <th className="px-4 py-3.5">Status</th>
                          <th className="px-4 py-3.5">Refunded At</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/[0.06] text-slate-200">
                        {refundLoading ? (
                          <tr><td colSpan="6" className="px-4 py-8 text-center text-slate-400">Loading refunds...</td></tr>
                        ) : refunds.length === 0 ? (
                          <tr><td colSpan="6" className="px-4 py-8 text-center text-slate-400">No refunds issued yet.</td></tr>
                        ) : (
                          refunds.map((r) => (
                            <tr key={r.id} className="hover:bg-white/[0.04]">
                              <td className="px-4 py-3 font-mono font-bold text-white">{r.payment_reference}</td>
                              <td className="px-4 py-3 font-mono">{r.invoice_number || r.invoice_id}</td>
                              <td className="px-4 py-3">{r.customer_name || '-'}</td>
                              <td className="px-4 py-3 font-mono font-bold text-rose-300">${parseFloat(r.amount).toFixed(2)}</td>
                              <td className="px-4 py-3"><span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase bg-amber-100 text-amber-300">{r.status}</span></td>
                              <td className="px-4 py-3 text-slate-500">{r.refunded_at ? new Date(r.refunded_at).toLocaleString() : '-'}</td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </Scroll3DSection>

            <Scroll3DSection id="analytics" onActive={setNavSection}>
              {/* ANALYTICS SECTION (Lifecycle + Regional Tax) */}
              <div className="space-y-6">
                <SectionHeader
                  title="Analytics & Regional Tax"
                  description="Subscription lifecycle distribution, churn rate, trial conversion, and tax collected by country."
                />
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                  {dashMetrics && (
                    <SurfaceCard className="p-5 sm:p-6 space-y-4">
                      <h3 className="text-sm font-bold text-white">Subscription Lifecycle Breakdown</h3>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
                        <div className="h-44">
                          <ResponsiveContainer width="100%" height="100%">
                            <PieChart>
                              <Pie
                                data={dashMetrics.status_breakdown.filter((s) => s.count > 0)}
                                dataKey="count"
                                nameKey="status"
                                cx="50%"
                                cy="50%"
                                innerRadius={40}
                                outerRadius={68}
                                paddingAngle={3}
                                animationDuration={800}
                              >
                                {dashMetrics.status_breakdown.filter((s) => s.count > 0).map((entry, idx) => (
                                  <Cell key={idx} fill={entry.color} />
                                ))}
                              </Pie>
                              <Tooltip contentStyle={{ backgroundColor: '#121122', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.12)', fontSize: '12px', color: '#F8FAFC' }} />
                            </PieChart>
                          </ResponsiveContainer>
                        </div>
                        <div className="space-y-2.5">
                          {dashMetrics.status_breakdown.map((item) => (
                            <div key={item.status} className="flex items-center space-x-2 text-xs">
                              <span className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ backgroundColor: item.color }}></span>
                              <span className="flex-1 text-slate-300 font-medium">{item.status}</span>
                              <span className="font-mono font-bold text-white">{item.count}</span>
                              <span className="font-mono text-slate-400 w-10 text-right">{item.percent}%</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    </SurfaceCard>
                  )}

                  {taxSummary && (
                    <SurfaceCard className="overflow-hidden">
                      <div className="px-5 py-4 border-b border-white/[0.08] flex items-center justify-between">
                        <h3 className="text-sm font-bold text-white">Regional Tax Summary</h3>
                        <span className="text-xs font-mono font-bold text-teal-300">
                          ${parseFloat(taxSummary.total_tax_collected || 0).toFixed(2)} collected
                        </span>
                      </div>
                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs">
                          <thead className="bg-white/[0.03] text-slate-400 font-semibold uppercase tracking-wider border-b border-white/[0.08]">
                            <tr>
                              <th className="px-4 py-2.5">Country</th>
                              <th className="px-4 py-2.5">Rule</th>
                              <th className="px-4 py-2.5">Invoices</th>
                              <th className="px-4 py-2.5 text-right">Tax</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-white/[0.06] text-slate-300">
                            {taxSummary.by_country.map((row) => (
                              <tr key={row.country} className="hover:bg-white/[0.03]">
                                <td className="px-4 py-2.5 font-bold text-white">{row.country}</td>
                                <td className="px-4 py-2.5 text-slate-400">{row.tax_label}</td>
                                <td className="px-4 py-2.5 font-mono">{row.invoice_count}</td>
                                <td className="px-4 py-2.5 text-right font-mono font-bold text-teal-300">${parseFloat(row.tax_amount).toFixed(2)}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </SurfaceCard>
                  )}
                </div>
              </div>
            </Scroll3DSection>

            <Scroll3DSection id="profile" onActive={setNavSection}>
              {/* PROFILE SECTION */}
              <div className="max-w-2xl mx-auto space-y-6">
                <div className="bg-[#11101E]/85 backdrop-blur-xl p-8 rounded-2xl border border-white/[0.08] shadow-sm">
                  <div className="w-14 h-14 bg-emerald-100 text-teal-300 rounded-full flex items-center justify-center mx-auto mb-4 font-bold text-xl">
                    ✓
                  </div>
                  <h2 className="text-xl font-bold text-center text-slate-100">JWT Session Authenticated</h2>
                  <p className="text-center text-xs text-slate-500 mt-1 mb-6">Active Session Token verified via JWT Bearer</p>

                  <div className="bg-white/[0.03] border border-white/[0.08] rounded-xl p-5 space-y-3">
                    <div className="flex justify-between items-center text-sm border-b border-white/[0.08] pb-2">
                      <span className="text-slate-500 font-medium">User Name:</span>
                      <span className="font-semibold text-slate-100">{user.name}</span>
                    </div>
                    <div className="flex justify-between items-center text-sm border-b border-white/[0.08] pb-2">
                      <span className="text-slate-500 font-medium">Email Address:</span>
                      <span className="font-semibold text-slate-100">{user.email}</span>
                    </div>
                    <div className="flex justify-between items-center text-sm border-b border-white/[0.08] pb-2">
                      <span className="text-slate-500 font-medium">Account Role:</span>
                      <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-indigo-100 text-violet-300 uppercase">
                        {user.role || 'customer'}
                      </span>
                    </div>
                    <div className="flex justify-between items-center text-sm">
                      <span className="text-slate-500 font-medium">User ID:</span>
                      <span className="font-mono text-xs text-slate-300">{user.id}</span>
                    </div>
                  </div>
                </div>
              </div>
            </Scroll3DSection>
          </main>
        </div>
      ) : (
        /* UNAUTHENTICATED SIGN IN / SIGN UP */
        <main className="relative z-10 max-w-md mx-auto w-full my-auto py-12 px-4">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45 }}
          >
            <div className="mb-6 text-center">
              <span className="inline-flex items-center px-3 py-1 rounded-full text-[11px] font-semibold bg-violet-500/15 text-violet-300 border border-violet-400/25 mb-3">
                ⚡ Automated Recurring Revenue Platform
              </span>
              <h2 className="text-2xl sm:text-3xl font-extrabold bg-gradient-to-r from-white via-violet-100 to-cyan-300 bg-clip-text text-transparent tracking-tight leading-tight">
                BillFlow Billing System
              </h2>
              <p className="text-xs text-slate-400 mt-1.5">
                Sign in or create an account to manage subscriptions &amp; billing.
              </p>
            </div>
            <div className="bg-[#11101E]/85 backdrop-blur-2xl rounded-2xl shadow-2xl shadow-black/50 border border-white/[0.10] overflow-hidden">
            <div className="grid grid-cols-2 border-b border-white/[0.08] bg-white/[0.03]/50">
              <button
                type="button"
                onClick={() => { setActiveTab('signin'); setError(''); }}
                className={`py-3.5 text-sm font-semibold text-center transition border-b-2 ${
                  activeTab === 'signin'
                    ? 'border-indigo-600 text-violet-400 bg-[#11101E]/85 backdrop-blur-xl'
                    : 'border-transparent text-slate-500 hover:text-slate-200'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => { setActiveTab('signup'); setError(''); }}
                className={`py-3.5 text-sm font-semibold text-center transition border-b-2 ${
                  activeTab === 'signup'
                    ? 'border-indigo-600 text-violet-400 bg-[#11101E]/85 backdrop-blur-xl'
                    : 'border-transparent text-slate-500 hover:text-slate-200'
                }`}
              >
                Sign Up
              </button>
            </div>

            <div className="p-8">
              {error && (
                <div className="mb-5 p-3 rounded-xl bg-rose-500/15 border border-rose-400/25 text-rose-300 text-xs font-medium">
                  ⚠️ {error}
                </div>
              )}
              {successMsg && (
                <div className="mb-5 p-3 rounded-xl bg-teal-500/15 border border-teal-400/25 text-teal-300 text-xs font-medium">
                  ✅ {successMsg}
                </div>
              )}

              {activeTab === 'signin' ? (
                <form onSubmit={handleSignIn} className="space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-200 uppercase tracking-wider mb-1">
                      Email Address
                    </label>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="user@example.com"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-white/15 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 transition"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-200 uppercase tracking-wider mb-1">
                      Password
                    </label>
                    <input
                      type="password"
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-white/15 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 transition"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-violet-600 to-purple-600 hover:from-violet-500 hover:to-purple-500 text-white font-semibold text-sm transition focus:outline-none focus:ring-2 focus:ring-indigo-500 disabled:opacity-50"
                  >
                    {loading ? 'Authenticating...' : 'Sign In'}
                  </button>
                </form>
              ) : (
                <form onSubmit={handleSignUp} className="space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-200 uppercase tracking-wider mb-1">
                      Full Name
                    </label>
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Jane Doe"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-white/15 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 transition"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-200 uppercase tracking-wider mb-1">
                      Email Address
                    </label>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="jane@example.com"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-white/15 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 transition"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-200 uppercase tracking-wider mb-1">
                      Password (min 6 characters)
                    </label>
                    <input
                      type="password"
                      required
                      minLength={6}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-white/15 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 transition"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-violet-600 to-purple-600 hover:from-violet-500 hover:to-purple-500 text-white font-semibold text-sm transition focus:outline-none focus:ring-2 focus:ring-indigo-500 disabled:opacity-50"
                  >
                    {loading ? 'Creating Account...' : 'Create Account'}
                  </button>
                </form>
              )}
            </div>
          </div>
          </motion.div>
        </main>
      )}

      {/* PLAN CHANGE & PRORATION MODAL (Task 2) */}
      {isPlanChangeModalOpen && selectedSubForChange && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-[#11101E]/85 backdrop-blur-xl rounded-2xl max-w-lg w-full p-6 shadow-xl border border-white/[0.08] space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center border-b border-white/[0.06] pb-3">
              <div>
                <h3 className="font-bold text-white text-base">Plan Change Screen</h3>
                <p className="text-xs text-slate-500">Upgrade or downgrade with fair mid-cycle proration</p>
              </div>
              <button
                onClick={() => setIsPlanChangeModalOpen(false)}
                className="text-slate-400 hover:text-slate-300 text-lg"
              >
                &times;
              </button>
            </div>

            {planChangeError && (
              <div className="p-3 bg-rose-500/15 text-rose-300 text-xs rounded-xl border border-rose-400/25">
                {planChangeError}
              </div>
            )}

            {/* Current Plan Card */}
            <div className="p-4 bg-white/[0.03] rounded-xl border border-white/[0.08] flex justify-between items-center">
              <div>
                <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block">
                  Current Plan
                </span>
                <div className="font-bold text-white text-sm">
                  {selectedSubForChange.plan ? selectedSubForChange.plan.name : 'Current Plan'}
                </div>
                <div className="text-xs text-slate-500">
                  Renewal: {new Date(selectedSubForChange.end_date).toLocaleDateString()}
                </div>
              </div>
              <div className="text-base font-bold text-white font-mono">
                ${selectedSubForChange.plan ? parseFloat(selectedSubForChange.plan.price).toFixed(2) : '0.00'}/month
              </div>
            </div>

            {/* Select New Plan */}
            <div>
              <label className="block text-xs font-semibold text-slate-200 uppercase tracking-wider mb-2">
                Select New Plan
              </label>
              <div className="space-y-2">
                {plans
                  .filter((p) => p.id !== selectedSubForChange.plan_id && p.is_active)
                  .map((p) => (
                    <label
                      key={p.id}
                      className={`flex items-center justify-between p-3 rounded-xl border cursor-pointer transition ${
                        targetPlanId === p.id
                          ? 'border-indigo-600 bg-violet-500/10 ring-1 ring-indigo-500'
                          : 'border-white/[0.08] hover:border-violet-400/25 hover:bg-white/[0.03]'
                      }`}
                    >
                      <div className="flex items-center space-x-3">
                        <input
                          type="radio"
                          name="target-plan"
                          value={p.id}
                          checked={targetPlanId === p.id}
                          onChange={() => handleTargetPlanSelect(p.id)}
                          className="text-violet-400 focus:ring-indigo-500"
                        />
                        <div>
                          <div className="text-xs font-bold text-slate-100">{p.name}</div>
                          <div className="text-[10px] text-slate-400 capitalize">{p.billing_interval} billing</div>
                        </div>
                      </div>
                      <div className="text-xs font-mono font-bold text-white">
                        ${parseFloat(p.price).toFixed(2)}/mo
                      </div>
                    </label>
                  ))}
              </div>
            </div>

            {/* Proration Preview (Before Confirming) */}
            {previewLoading ? (
              <div className="p-4 text-center text-xs text-slate-400">Calculating proration...</div>
            ) : prorationPreview ? (
              <div className="p-4 bg-violet-500/10 rounded-xl border border-violet-400/25 space-y-2.5">
                <div className="flex items-center justify-between border-b border-violet-400/25 pb-2">
                  <span className="text-xs font-bold text-indigo-950 uppercase tracking-wider">
                    Plan Upgrade Summary
                  </span>
                  <span className="text-[11px] px-2 py-0.5 rounded-full bg-indigo-200 text-indigo-800 font-semibold">
                    {prorationPreview.proration.remaining_days} Days Remaining
                  </span>
                </div>

                <div className="space-y-1.5 text-xs text-slate-200">
                  <div className="flex justify-between items-center">
                    <span className="text-slate-300">Unused Plan Credit:</span>
                    <span className="font-mono font-bold text-emerald-600">
                      -${parseFloat(prorationPreview.proration.unused_credit).toFixed(2)}
                    </span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-slate-300">New Plan Charge:</span>
                    <span className="font-mono font-bold text-white">
                      +${parseFloat(prorationPreview.proration.new_charge).toFixed(2)}
                    </span>
                  </div>
                  <div className="flex justify-between items-center pt-2 border-t border-violet-400/25 text-sm font-bold text-indigo-950">
                    <span>Amount Due:</span>
                    <span className="font-mono font-extrabold text-violet-300">
                      ${parseFloat(prorationPreview.proration.net_amount_due).toFixed(2)}
                    </span>
                  </div>
                </div>
              </div>
            ) : null}

            <div className="flex justify-end space-x-2 pt-2 border-t border-white/[0.06]">
              <button
                type="button"
                onClick={() => setIsPlanChangeModalOpen(false)}
                className="px-4 py-2 text-xs font-semibold text-slate-300 hover:bg-white/[0.06] rounded-xl transition"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={confirmLoading || !targetPlanId || !prorationPreview}
                onClick={handleConfirmPlanChange}
                className="px-4 py-2 text-xs font-semibold bg-gradient-to-r from-violet-600 to-purple-600 hover:from-violet-500 hover:to-purple-500 text-white rounded-xl shadow-sm transition disabled:opacity-50"
              >
                {confirmLoading ? 'Applying...' : 'Confirm Upgrade'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* PROCESS PAYMENT MODAL (Task 3) */}
      {isProcessModalOpen && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-[#11101E]/85 backdrop-blur-xl rounded-2xl max-w-md w-full p-6 shadow-xl border border-white/[0.08] space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center border-b border-white/[0.06] pb-3">
              <div>
                <h3 className="font-bold text-white text-base">💳 Process Payment</h3>
                <p className="text-xs text-slate-500">Simulate payment via mock gateway (80% success / 20% failure)</p>
              </div>
              <button
                onClick={() => { setIsProcessModalOpen(false); setProcessResult(null); setProcessError(''); }}
                className="text-slate-400 hover:text-slate-300 text-lg"
              >
                &times;
              </button>
            </div>

            {processResult ? (
              <div className={`p-4 rounded-xl border space-y-3 ${processResult.status === 'success' ? 'bg-teal-500/15 border-teal-400/25' : 'bg-rose-500/15 border-rose-400/25'}`}>
                <div className="flex items-center space-x-2">
                  <span className="text-xl">{processResult.status === 'success' ? '✅' : '❌'}</span>
                  <span className={`font-bold text-sm ${processResult.status === 'success' ? 'text-teal-200' : 'text-rose-200'}`}>
                    Payment {processResult.status === 'success' ? 'Successful' : 'Failed'}
                  </span>
                </div>
                <div className="text-xs space-y-1.5 text-slate-200">
                  <div className="flex justify-between"><span className="text-slate-500">Transaction ID:</span><span className="font-mono font-bold">{processResult.payment_reference}</span></div>
                  <div className="flex justify-between"><span className="text-slate-500">Amount:</span><span className="font-mono font-bold">₹{parseFloat(processResult.amount).toFixed(2)}</span></div>
                  <div className="flex justify-between"><span className="text-slate-500">Invoice:</span><span className="font-mono">{processResult.invoice_number || processResult.invoice_id}</span></div>
                  <div className="flex justify-between"><span className="text-slate-500">Webhook Event:</span><span className="font-semibold text-violet-300">{processResult.webhook_outcome?.event || processResult.webhook_event || '-'}</span></div>
                  {(processResult.webhook_outcome?.message || processResult.message) && (
                    <div className="mt-2 text-[11px] text-slate-500 italic">{processResult.webhook_outcome?.message || processResult.message}</div>
                  )}
                </div>
                <button
                  onClick={() => { setIsProcessModalOpen(false); setProcessResult(null); }}
                  className="w-full py-2 bg-gradient-to-r from-violet-600 to-purple-600 hover:from-violet-500 hover:to-purple-500 text-white rounded-xl text-xs font-semibold transition"
                >
                  Close
                </button>
              </div>
            ) : (
              <form onSubmit={handleProcessPaymentSubmit} className="space-y-4">
                {processError && (
                  <div className="p-3 bg-rose-500/15 text-rose-300 text-xs rounded-xl border border-rose-400/25">{processError}</div>
                )}

                <div>
                  <label className="block text-xs font-semibold text-slate-200 mb-1">Select Invoice</label>
                  {invoices.filter((inv) => (inv.status || '').toLowerCase() === 'unpaid').length > 0 ? (
                    <select
                      value={processInvoiceId}
                      onChange={(e) => {
                        const selected = invoices.find((inv) => String(inv.id) === e.target.value);
                        setProcessInvoiceId(e.target.value);
                        if (selected) {
                          setProcessAmount(parseFloat(selected.total_amount).toFixed(2));
                        }
                      }}
                      required
                      className="w-full px-3.5 py-2.5 rounded-xl border border-white/15 text-sm bg-[#11101E]/85 backdrop-blur-xl focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    >
                      <option value="">-- Choose an unpaid invoice --</option>
                      {invoices
                        .filter((inv) => (inv.status || '').toLowerCase() === 'unpaid')
                        .map((inv) => (
                          <option key={inv.id} value={inv.id}>
                            {inv.invoice_number} — {inv.customer_name || 'Customer'} (₹{parseFloat(inv.total_amount).toFixed(2)})
                          </option>
                        ))}
                    </select>
                  ) : (
                    <input
                      type="text"
                      value={processInvoiceId}
                      onChange={(e) => setProcessInvoiceId(e.target.value)}
                      placeholder="Paste Invoice UUID..."
                      required
                      className="w-full px-3.5 py-2.5 rounded-xl border border-white/15 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                  )}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-200 mb-1">Amount (₹)</label>
                  <input
                    type="number"
                    min="0.01"
                    step="0.01"
                    value={processAmount}
                    onChange={(e) => setProcessAmount(e.target.value)}
                    placeholder="e.g. 499"
                    required
                    className="w-full px-3.5 py-2.5 rounded-xl border border-white/15 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-200 mb-2">Simulation Mode</label>
                  <div className="space-y-2">
                    {[
                      { value: 'random', label: '🎲 Random (80% success, 20% fail)', badge: 'Default' },
                      { value: 'success', label: '✅ Force Success', badge: null },
                      { value: 'failure', label: '❌ Force Failure', badge: null }
                    ].map((opt) => (
                      <label
                        key={opt.value}
                        className={`flex items-center justify-between p-3 rounded-xl border cursor-pointer text-xs transition ${
                          simulateMode === opt.value
                            ? 'border-emerald-500 bg-teal-500/15/40 ring-1 ring-emerald-500'
                            : 'border-white/[0.08] hover:border-teal-400/25 hover:bg-white/[0.03]'
                        }`}
                      >
                        <div className="flex items-center space-x-2">
                          <input
                            type="radio"
                            name="sim-mode"
                            value={opt.value}
                            checked={simulateMode === opt.value}
                            onChange={() => setSimulateMode(opt.value)}
                            className="text-emerald-600"
                          />
                          <span className="text-slate-100 font-medium">{opt.label}</span>
                        </div>
                        {opt.badge && (
                          <span className="text-[10px] px-2 py-0.5 bg-white/10 text-slate-300 rounded-full font-semibold">{opt.badge}</span>
                        )}
                      </label>
                    ))}
                  </div>
                </div>

                <div className="flex justify-end space-x-2 pt-2 border-t border-white/[0.06]">
                  <button
                    type="button"
                    onClick={() => { setIsProcessModalOpen(false); setProcessError(''); }}
                    className="px-4 py-2 text-xs font-semibold text-slate-300 hover:bg-white/[0.06] rounded-xl transition"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={processLoading}
                    className="px-4 py-2 text-xs font-semibold bg-gradient-to-r from-teal-600 to-emerald-600 hover:from-teal-500 hover:to-emerald-500 text-white rounded-xl shadow-sm transition disabled:opacity-50"
                  >
                    {processLoading ? 'Processing...' : 'Process Payment'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* PAYMENT DETAILS MODAL (Task 3) */}
      {selectedPayment && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-[#11101E]/85 backdrop-blur-xl rounded-2xl max-w-md w-full p-6 shadow-xl border border-white/[0.08] space-y-4">
            <div className="flex justify-between items-center border-b border-white/[0.06] pb-3">
              <div>
                <h3 className="font-bold text-white text-base">Payment Details</h3>
                <p className="text-xs text-slate-500">Transaction record and status</p>
              </div>
              <button onClick={() => setSelectedPayment(null)} className="text-slate-400 hover:text-slate-300 text-lg">&times;</button>
            </div>
            <div className="space-y-2.5 text-sm">
              {[
                { label: 'Invoice No', value: selectedPayment.invoice_number || `INV-${selectedPayment.invoice_id}`, mono: true },
                { label: 'Amount', value: `₹${parseFloat(selectedPayment.amount).toFixed(2)}`, mono: true },
                { label: 'Status', value: selectedPayment.status },
                { label: 'Transaction ID', value: selectedPayment.payment_reference || selectedPayment.id, mono: true },
                { label: 'Date of Payment', value: selectedPayment.created_at ? new Date(selectedPayment.created_at).toLocaleString() : '-' },
              ].map(({ label, value, mono }) => (
                <div key={label} className="flex justify-between items-center py-2 border-b border-white/[0.06] last:border-0">
                  <span className="text-slate-500 text-xs font-medium">{label}:</span>
                  <span className={`${mono ? 'font-mono font-bold text-white' : 'font-semibold text-slate-100'} text-xs`}>{value}</span>
                </div>
              ))}
            </div>
            <button
              onClick={() => setSelectedPayment(null)}
              className="w-full py-2 bg-white/[0.06] hover:bg-white/10 text-slate-200 rounded-xl text-xs font-semibold transition"
            >
              Close
            </button>
          </div>
        </div>
      )}

      {/* CREATE PLAN MODAL */}
      {isPlanModalOpen && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-[#11101E]/85 backdrop-blur-xl rounded-2xl max-w-md w-full p-6 shadow-xl border border-white/[0.08] space-y-4">
            <div className="flex justify-between items-center border-b border-white/[0.06] pb-3">
              <h3 className="font-bold text-white text-base">📦 Create Plan</h3>
              <button onClick={() => setIsPlanModalOpen(false)} className="text-slate-400 hover:text-slate-300 text-lg">&times;</button>
            </div>
            {planFormError && <div className="p-3 bg-rose-500/15 text-rose-300 text-xs rounded-xl border border-rose-400/25">{planFormError}</div>}
            <form onSubmit={handleCreatePlan} className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-200 mb-1">Plan Name</label>
                <input type="text" required value={planForm.name} onChange={(e) => setPlanForm({ ...planForm, name: e.target.value })} placeholder="e.g. Growth Plan" className="w-full px-3 py-2 rounded-xl border border-white/15" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-200 mb-1">Price ($)</label>
                  <input type="number" step="0.01" min="0.01" required value={planForm.price} onChange={(e) => setPlanForm({ ...planForm, price: e.target.value })} placeholder="49.00" className="w-full px-3 py-2 rounded-xl border border-white/15" />
                </div>
                <div>
                  <label className="block font-semibold text-slate-200 mb-1">Interval</label>
                  <select value={planForm.billing_interval} onChange={(e) => setPlanForm({ ...planForm, billing_interval: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-white/15 bg-[#11101E]">
                    <option value="monthly">Monthly</option>
                    <option value="annual">Annual</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-200 mb-1">Code (optional)</label>
                  <input type="text" value={planForm.code} onChange={(e) => setPlanForm({ ...planForm, code: e.target.value })} placeholder="growth-monthly" className="w-full px-3 py-2 rounded-xl border border-white/15" />
                </div>
                <div>
                  <label className="block font-semibold text-slate-200 mb-1">Trial Days</label>
                  <input type="number" min="0" value={planForm.trial_days} onChange={(e) => setPlanForm({ ...planForm, trial_days: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-white/15" />
                </div>
              </div>
              <div className="flex justify-end space-x-2 pt-2">
                <button type="button" onClick={() => setIsPlanModalOpen(false)} className="px-4 py-2 text-slate-300 hover:bg-white/[0.06] rounded-xl font-semibold">Cancel</button>
                <button type="submit" className="px-4 py-2 bg-gradient-to-r from-violet-600 to-purple-600 hover:from-violet-500 hover:to-purple-500 text-white rounded-xl font-semibold">Create Plan</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ADD CUSTOMER MODAL */}
      {isCustModalOpen && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-[#11101E]/85 backdrop-blur-xl rounded-2xl max-w-md w-full p-6 shadow-xl border border-white/[0.08] space-y-4">
            <div className="flex justify-between items-center border-b border-white/[0.06] pb-3">
              <h3 className="font-bold text-white text-base">👥 Add Customer</h3>
              <button onClick={() => setIsCustModalOpen(false)} className="text-slate-400 hover:text-slate-300 text-lg">&times;</button>
            </div>
            {custFormError && <div className="p-3 bg-rose-500/15 text-rose-300 text-xs rounded-xl border border-rose-400/25">{custFormError}</div>}
            <form onSubmit={handleCreateCustomer} className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-200 mb-1">Full Name</label>
                <input type="text" required value={custForm.name} onChange={(e) => setCustForm({ ...custForm, name: e.target.value })} placeholder="Jane Doe" className="w-full px-3 py-2 rounded-xl border border-white/15" />
              </div>
              <div>
                <label className="block font-semibold text-slate-200 mb-1">Email</label>
                <input type="email" required value={custForm.email} onChange={(e) => setCustForm({ ...custForm, email: e.target.value })} placeholder="jane@company.com" className="w-full px-3 py-2 rounded-xl border border-white/15" />
              </div>
              <div>
                <label className="block font-semibold text-slate-200 mb-1">Company (optional)</label>
                <input type="text" value={custForm.company_name} onChange={(e) => setCustForm({ ...custForm, company_name: e.target.value })} placeholder="Acme Inc." className="w-full px-3 py-2 rounded-xl border border-white/15" />
              </div>
              <div className="flex justify-end space-x-2 pt-2">
                <button type="button" onClick={() => setIsCustModalOpen(false)} className="px-4 py-2 text-slate-300 hover:bg-white/[0.06] rounded-xl font-semibold">Cancel</button>
                <button type="submit" className="px-4 py-2 bg-gradient-to-r from-violet-600 to-purple-600 hover:from-violet-500 hover:to-purple-500 text-white rounded-xl font-semibold">Add Customer</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* CREATE SUBSCRIPTION MODAL */}
      {isCreateSubModalOpen && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-[#11101E]/85 backdrop-blur-xl rounded-2xl max-w-md w-full p-6 shadow-xl border border-white/[0.08] space-y-4">
            <div className="flex justify-between items-center border-b border-white/[0.06] pb-3">
              <h3 className="font-bold text-white text-base">🔁 New Subscription</h3>
              <button onClick={() => setIsCreateSubModalOpen(false)} className="text-slate-400 hover:text-slate-300 text-lg">&times;</button>
            </div>
            {newSubError && <div className="p-3 bg-rose-500/15 text-rose-300 text-xs rounded-xl border border-rose-400/25">{newSubError}</div>}
            <form onSubmit={handleCreateSubscription} className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-200 mb-1">Customer</label>
                <select required value={newSubForm.customer_id} onChange={(e) => setNewSubForm({ ...newSubForm, customer_id: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-white/15 bg-[#11101E]">
                  <option value="">-- Select Customer --</option>
                  {customers.map((c) => <option key={c.id} value={c.id}>{c.name} ({c.email})</option>)}
                </select>
              </div>
              <div>
                <label className="block font-semibold text-slate-200 mb-1">Plan</label>
                <select required value={newSubForm.plan_id} onChange={(e) => setNewSubForm({ ...newSubForm, plan_id: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-white/15 bg-[#11101E]">
                  <option value="">-- Select Plan --</option>
                  {plans.filter(p => p.is_active).map((p) => <option key={p.id} value={p.id}>{p.name} (${parseFloat(p.price).toFixed(2)}/{p.billing_interval})</option>)}
                </select>
              </div>
              <label className="flex items-center space-x-2 pt-1 cursor-pointer">
                <input type="checkbox" checked={newSubForm.start_with_trial} onChange={(e) => setNewSubForm({ ...newSubForm, start_with_trial: e.target.checked })} />
                <span className="text-slate-200 font-medium">Start with trial period (if plan has trial days)</span>
              </label>
              <div className="flex justify-end space-x-2 pt-2">
                <button type="button" onClick={() => setIsCreateSubModalOpen(false)} className="px-4 py-2 text-slate-300 hover:bg-white/[0.06] rounded-xl font-semibold">Cancel</button>
                <button type="submit" className="px-4 py-2 bg-gradient-to-r from-violet-600 to-purple-600 hover:from-violet-500 hover:to-purple-500 text-white rounded-xl font-semibold">Create Subscription</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ISSUE REFUND MODAL */}
      {isRefundModalOpen && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-[#11101E]/85 backdrop-blur-xl rounded-2xl max-w-md w-full p-6 shadow-xl border border-white/[0.08] space-y-4">
            <div className="flex justify-between items-center border-b border-white/[0.06] pb-3">
              <h3 className="font-bold text-white text-base">↩️ Issue Refund</h3>
              <button onClick={() => setIsRefundModalOpen(false)} className="text-slate-400 hover:text-slate-300 text-lg">&times;</button>
            </div>
            {refundError && <div className="p-3 bg-rose-500/15 text-rose-300 text-xs rounded-xl border border-rose-400/25">{refundError}</div>}
            <form onSubmit={handleIssueRefund} className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-200 mb-1">Paid Invoice</label>
                <select required value={refundForm.invoice_id} onChange={(e) => setRefundForm({ ...refundForm, invoice_id: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-white/15 bg-[#11101E]">
                  <option value="">-- Select Paid Invoice --</option>
                  {invoices.filter((i) => (i.status || '').toLowerCase() === 'paid').map((i) => (
                    <option key={i.id} value={i.id}>{i.invoice_number} — {i.customer_name} (${parseFloat(i.total_amount).toFixed(2)})</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-semibold text-slate-200 mb-1">Reason</label>
                <input type="text" required value={refundForm.reason} onChange={(e) => setRefundForm({ ...refundForm, reason: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-white/15" />
              </div>
              <label className="flex items-center space-x-2 cursor-pointer">
                <input type="checkbox" checked={refundForm.prorate_unused} onChange={(e) => setRefundForm({ ...refundForm, prorate_unused: e.target.checked })} />
                <span className="text-slate-200">Prorate refund by unused days in cycle</span>
              </label>
              <label className="flex items-center space-x-2 cursor-pointer">
                <input type="checkbox" checked={refundForm.cancel_subscription} onChange={(e) => setRefundForm({ ...refundForm, cancel_subscription: e.target.checked })} />
                <span className="text-slate-200">Also cancel linked subscription</span>
              </label>
              <div className="flex justify-end space-x-2 pt-2">
                <button type="button" onClick={() => setIsRefundModalOpen(false)} className="px-4 py-2 text-slate-300 hover:bg-white/[0.06] rounded-xl font-semibold">Cancel</button>
                <button type="submit" className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl font-semibold">Confirm Refund</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* CUSTOMER BILLING TIMELINE & ACTIVITY SUMMARY MODAL (M3 - Task 3) */}
      {(selectedCustomerHistory || custTimelineLoading) && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-[#11101E] rounded-2xl max-w-2xl w-full p-6 shadow-xl border border-white/[0.08] space-y-5 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center border-b border-white/[0.06] pb-3">
              <div>
                <h3 className="font-bold text-white text-base">
                  {selectedCustomerHistory ? `${selectedCustomerHistory.customer_name} — Billing Timeline` : 'Loading Timeline...'}
                </h3>
                <p className="text-xs text-slate-400">
                  {selectedCustomerHistory?.company_name || selectedCustomerHistory?.email || ''}
                </p>
              </div>
              <button
                onClick={() => { setSelectedCustomerHistory(null); setSelectedCustomerSummary(null); }}
                className="text-slate-400 hover:text-white text-lg"
              >
                &times;
              </button>
            </div>

            {custTimelineLoading ? (
              <div className="py-10 text-center text-xs text-slate-400">Loading customer activity...</div>
            ) : (
              <>
                {selectedCustomerSummary && (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {[
                      { label: 'Invoices', val: selectedCustomerSummary.total_invoices },
                      { label: 'Total Paid', val: `$${parseFloat(selectedCustomerSummary.total_paid).toFixed(2)}` },
                      { label: 'Failed Payments', val: selectedCustomerSummary.failed_payments },
                      { label: 'Refunds', val: selectedCustomerSummary.refunds },
                    ].map((s) => (
                      <div key={s.label} className="p-3 bg-white/[0.04] border border-white/[0.08] rounded-xl text-center">
                        <div className="text-lg font-bold font-mono text-white">{s.val}</div>
                        <div className="text-[11px] text-slate-400 mt-0.5">{s.label}</div>
                      </div>
                    ))}
                  </div>
                )}

                <div className="space-y-2.5">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">Chronological Events</h4>
                  {(!selectedCustomerHistory?.events || selectedCustomerHistory.events.length === 0) ? (
                    <p className="text-xs text-slate-400 py-4 text-center">No billing events recorded yet.</p>
                  ) : (
                    selectedCustomerHistory.events.map((ev, idx) => (
                      <div key={idx} className="p-3 bg-white/[0.03] border border-white/[0.08] rounded-xl flex items-center justify-between gap-3 text-xs">
                        <div>
                          <div className="font-bold text-white">{ev.title}</div>
                          <div className="text-slate-400 text-[11px]">{ev.description}</div>
                        </div>
                        <div className="text-right flex-shrink-0">
                          {ev.amount !== null && ev.amount !== undefined && (
                            <div className="font-mono font-bold text-teal-300">${parseFloat(ev.amount).toFixed(2)}</div>
                          )}
                          <div className="text-[10px] text-slate-500">
                            {ev.timestamp ? new Date(ev.timestamp).toLocaleDateString() : '-'}
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* FOOTER */}
      <footer className="text-center text-xs text-slate-400 py-4 mt-auto border-t border-white/[0.08] bg-[#11101E]">
        BillFlow — Subscription Billing Automation System &copy; {new Date().getFullYear()}
      </footer>
    </div>
  );
}
