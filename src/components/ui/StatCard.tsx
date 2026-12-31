import React from 'react';
import { Card, CardContent } from './Card';
import { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

interface StatCardProps {
  title: string;
  value: string | number;
  icon: LucideIcon;
  description?: string;
  trend?: 'up' | 'down' | 'neutral';
  trendValue?: string;
  className?: string;
}

export function StatCard({ title, value, icon: Icon, description, trend, trendValue, className }: StatCardProps) {
  return (
    <Card className={className}>
      <CardContent className="p-6">
        <div className="flex items-center justify-between space-y-0 pb-2">
          <p className="text-sm font-medium text-gray-500">{title}</p>
          <div className="h-10 w-10 bg-blue-50 text-blue-600 rounded-lg flex items-center justify-center">
            <Icon className="h-5 w-5" />
          </div>
        </div>
        <div className="flex flex-col gap-1">
          <div className="text-2xl font-bold text-gray-900">{value}</div>
          {(description || trendValue) && (
            <p className="text-xs text-gray-500 flex items-center gap-1">
              {trendValue && (
                <span className={cn(
                  "font-medium",
                  trend === 'up' ? "text-green-600" : trend === 'down' ? "text-red-600" : "text-gray-600"
                )}>
                  {trendValue}
                </span>
              )}
              {description}
            </p>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
