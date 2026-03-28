import { useState, useMemo } from 'react';
import { 
  AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell 
} from 'recharts';
import { format, subDays, subWeeks, subMonths, isWithinInterval, startOfDay, endOfDay, startOfWeek, endOfWeek, startOfMonth, endOfMonth } from 'date-fns';
import { TrendingUp } from 'lucide-react';
import type { Expense } from '../../data/types';

interface ExpenseChartsProps {
  expenses: Expense[];
}

type ViewType = 'daily' | 'weekly' | 'monthly';

export default function ExpenseCharts({ expenses }: ExpenseChartsProps) {
  const [view, setView] = useState<ViewType>('daily');

  const chartData = useMemo(() => {
    const now = new Date();

    if (view === 'daily') {
      // Last 14 days
      const days = Array.from({ length: 14 }, (_, i) => subDays(now, 13 - i));
      return days.map(day => {
        const dayStart = startOfDay(day);
        const dayEnd = endOfDay(day);
        const amount = expenses
          .filter(e => {
            const date = new Date(e.date);
            return isWithinInterval(date, { start: dayStart, end: dayEnd });
          })
          .reduce((sum, e) => sum + e.amount, 0);
        return {
          name: format(day, 'MMM dd'),
          amount
        };
      });
    } else if (view === 'weekly') {
      // Last 8 weeks
      const weeks = Array.from({ length: 8 }, (_, i) => subWeeks(now, 7 - i));
      return weeks.map(week => {
        const weekStart = startOfWeek(week);
        const weekEnd = endOfWeek(week);
        const amount = expenses
          .filter(e => {
            const date = new Date(e.date);
            return isWithinInterval(date, { start: weekStart, end: weekEnd });
          })
          .reduce((sum, e) => sum + e.amount, 0);
        return {
          name: `Week of ${format(weekStart, 'MMM dd')}`,
          amount
        };
      });
    } else {
      // Last 6 months
      const months = Array.from({ length: 6 }, (_, i) => subMonths(now, 5 - i));
      return months.map(month => {
        const monthStart = startOfMonth(month);
        const monthEnd = endOfMonth(month);
        const amount = expenses
          .filter(e => {
            const date = new Date(e.date);
            return isWithinInterval(date, { start: monthStart, end: monthEnd });
          })
          .reduce((sum, e) => sum + e.amount, 0);
        return {
          name: format(month, 'MMMM'),
          amount
        };
      });
    }
  }, [expenses, view]);

  const formatCurrency = (amount: number) => `Rs. ${amount.toLocaleString()}`;

  return (
    <div className="expense-charts-card">
      <div className="expense-charts-header">
        <div className="expense-charts-title">
          <TrendingUp size={20} />
          <h3>Expense Analytics</h3>
        </div>
        <div className="expense-charts-tabs">
          <button 
            className={`chart-tab ${view === 'daily' ? 'active' : ''}`}
            onClick={() => setView('daily')}
          >
            Daily
          </button>
          <button 
            className={`chart-tab ${view === 'weekly' ? 'active' : ''}`}
            onClick={() => setView('weekly')}
          >
            Weekly
          </button>
          <button 
            className={`chart-tab ${view === 'monthly' ? 'active' : ''}`}
            onClick={() => setView('monthly')}
          >
            Monthly
          </button>
        </div>
      </div>

      <div className="expense-charts-body">
        <ResponsiveContainer width="100%" height={300}>
          {view === 'daily' ? (
            <AreaChart data={chartData}>
              <defs>
                <linearGradient id="colorAmount" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#6366f1" stopOpacity={0.3}/>
                  <stop offset="95%" stopColor="#6366f1" stopOpacity={0}/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--color-border)" opacity={0.5} />
              <XAxis 
                dataKey="name" 
                axisLine={false} 
                tickLine={false} 
                tick={{ fill: 'var(--color-text-muted)', fontSize: 12 }}
                dy={10}
              />
              <YAxis 
                axisLine={false} 
                tickLine={false} 
                tick={{ fill: 'var(--color-text-muted)', fontSize: 12 }}
                tickFormatter={(value) => `Rs. ${value >= 1000 ? (value / 1000) + 'k' : value}`}
              />
              <Tooltip 
                contentStyle={{ 
                  background: 'var(--color-bg-card)', 
                  border: '1px solid var(--color-border)', 
                  borderRadius: '12px',
                  boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)'
                }}
                formatter={(value: number) => [formatCurrency(value), 'Amount']}
              />
              <Area 
                type="monotone" 
                dataKey="amount" 
                stroke="#6366f1" 
                strokeWidth={3}
                fillOpacity={1} 
                fill="url(#colorAmount)" 
              />
            </AreaChart>
          ) : (
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--color-border)" opacity={0.5} />
              <XAxis 
                dataKey="name" 
                axisLine={false} 
                tickLine={false} 
                tick={{ fill: 'var(--color-text-muted)', fontSize: 12 }}
                dy={10}
              />
              <YAxis 
                axisLine={false} 
                tickLine={false} 
                tick={{ fill: 'var(--color-text-muted)', fontSize: 12 }}
                tickFormatter={(value) => `Rs. ${value >= 1000 ? (value / 1000) + 'k' : value}`}
              />
              <Tooltip 
                cursor={{ fill: 'var(--color-bg-secondary)', opacity: 0.4 }}
                contentStyle={{ 
                  background: 'var(--color-bg-card)', 
                  border: '1px solid var(--color-border)', 
                  borderRadius: '12px',
                  boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)'
                }}
                formatter={(value: number) => [formatCurrency(value), 'Amount']}
              />
              <Bar 
                dataKey="amount" 
                fill="#6366f1" 
                radius={[6, 6, 0, 0]} 
                barSize={window.innerWidth < 768 ? 20 : 40}
              >
                {chartData.map((_entry, index) => (
                  <Cell key={`cell-${index}`} fillOpacity={0.8 + (index / chartData.length) * 0.2} />
                ))}
              </Bar>
            </BarChart>
          )}
        </ResponsiveContainer>
      </div>
    </div>
  );
}
