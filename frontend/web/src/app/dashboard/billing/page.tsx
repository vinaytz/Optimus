'use client';

import { useEffect, useState } from 'react';
import { Card, CardContent, Button, Badge, Spinner, Separator } from '@/components/ui';
import { CreditCard, Receipt, ArrowRight, CheckCircle, Clock, XCircle } from 'lucide-react';
import api from '@/lib/api';
import toast from 'react-hot-toast';

interface Payment {
  _id: string;
  amount: number;
  currency: string;
  status: string;
  description?: string;
  createdAt: string;
  razorpayOrderId?: string;
}

declare global {
  interface Window {
    Razorpay: any;
  }
}

export default function BillingPage() {
  const [payments, setPayments] = useState<Payment[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadPayments();
  }, []);

  const loadPayments = async () => {
    try {
      const { data } = await api.get('/api/payments/orders');
      setPayments(data.data || []);
    } catch {
      setPayments([]);
    } finally {
      setLoading(false);
    }
  };

  const statusIcon = (status: string) => {
    switch (status) {
      case 'paid': case 'captured': return <CheckCircle className="h-4 w-4 text-success-600" />;
      case 'pending': case 'created': return <Clock className="h-4 w-4 text-warning-600" />;
      case 'failed': return <XCircle className="h-4 w-4 text-danger-600" />;
      default: return <Receipt className="h-4 w-4 text-surface-400" />;
    }
  };

  const statusVariant = (status: string): 'success' | 'warning' | 'danger' | 'default' => {
    switch (status) {
      case 'paid': case 'captured': return 'success';
      case 'pending': case 'created': return 'warning';
      case 'failed': return 'danger';
      default: return 'default';
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-heading-2 text-surface-950">Billing &amp; Payments</h1>
        <p className="text-body-sm text-surface-500 mt-1">View your payment history and manage subscriptions</p>
      </div>

      {/* Summary cards */}
      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardContent className="p-5 flex items-center gap-4">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-50">
              <CreditCard className="h-5 w-5 text-brand-600" />
            </div>
            <div>
              <p className="text-heading-4 text-surface-900 font-bold">
                ₹{payments.filter((p) => p.status === 'paid' || p.status === 'captured').reduce((sum, p) => sum + p.amount, 0).toLocaleString()}
              </p>
              <p className="text-caption text-surface-500">Total Paid</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5 flex items-center gap-4">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-success-50">
              <CheckCircle className="h-5 w-5 text-success-600" />
            </div>
            <div>
              <p className="text-heading-4 text-surface-900 font-bold">
                {payments.filter((p) => p.status === 'paid' || p.status === 'captured').length}
              </p>
              <p className="text-caption text-surface-500">Successful</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5 flex items-center gap-4">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-warning-50">
              <Clock className="h-5 w-5 text-warning-600" />
            </div>
            <div>
              <p className="text-heading-4 text-surface-900 font-bold">
                {payments.filter((p) => p.status === 'pending' || p.status === 'created').length}
              </p>
              <p className="text-caption text-surface-500">Pending</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Payment history */}
      <Card>
        <CardContent className="p-6">
          <h2 className="text-heading-4 text-surface-900 mb-4">Payment History</h2>

          {loading ? (
            <div className="flex justify-center py-12"><Spinner /></div>
          ) : payments.length === 0 ? (
            <div className="py-12 text-center">
              <Receipt className="h-10 w-10 text-surface-300 mx-auto mb-3" />
              <p className="text-body-sm text-surface-500">No payments found.</p>
            </div>
          ) : (
            <div className="space-y-2">
              {payments.map((payment) => (
                <div key={payment._id} className="flex items-center justify-between rounded-lg border border-surface-200 p-4 hover:bg-surface-50 transition-colors">
                  <div className="flex items-center gap-3">
                    {statusIcon(payment.status)}
                    <div>
                      <p className="text-body-sm font-medium text-surface-900">
                        {payment.description || `Order #${payment.razorpayOrderId?.slice(-8) || payment._id.slice(-8)}`}
                      </p>
                      <p className="text-caption text-surface-500">
                        {new Date(payment.createdAt).toLocaleDateString('en-US', {
                          month: 'short',
                          day: 'numeric',
                          year: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <Badge variant={statusVariant(payment.status)}>{payment.status}</Badge>
                    <span className="text-body-sm font-semibold text-surface-900">
                      ₹{payment.amount.toLocaleString()}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
