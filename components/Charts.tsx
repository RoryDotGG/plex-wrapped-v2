import React from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  ResponsiveContainer,
  Cell,
  Tooltip,
  AreaChart,
  Area,
  LabelList,
  Rectangle
} from 'recharts';

interface GenreData {
  name: string;
  percent: number;
  color: string;
}

export const GenreChart: React.FC<{ data: GenreData[] }> = ({ data }) => {
  if (!data || data.length === 0) {
    return (
      <div className="w-full h-64 mt-4 flex items-center justify-center text-xs text-gray-500">
        No genre data yet
      </div>
    );
  }

  return (
    <div className="w-full h-64 min-h-[256px] mt-4">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart 
          data={data} 
          layout="vertical" 
          margin={{ left: 0, right: 35, top: 0, bottom: 0 }}
        >
          <XAxis type="number" hide domain={[0, 100]} />
          <YAxis 
            type="category" 
            dataKey="name" 
            width={80} 
            tick={{ fill: '#d1d5db', fontSize: 14, fontWeight: 600, fontFamily: 'Outfit, sans-serif' }}
            tickLine={false}
            axisLine={false}
          />
          <Bar 
            dataKey="percent" 
            radius={[0, 6, 6, 0]} 
            barSize={32} 
            background={<Rectangle fill="rgba(255,255,255,0.05)" radius={[0, 6, 6, 0]} />}
          >
            {data.map((entry, index) => (
              <Cell key={`cell-${index}`} fill={entry.color} />
            ))}
            <LabelList 
              dataKey="percent" 
              position="right" 
              fill="#ffffff" 
              formatter={(val: number) => `${val}%`}
              style={{ fontWeight: 'bold', fontSize: '14px', fontFamily: 'Space Grotesk, sans-serif' }}
            />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
};

export const ActivityChart: React.FC<{ data: { hour: string; value: number }[] }> = ({ data }) => {
  if (!data || data.length === 0) {
    return (
      <div className="w-full h-full flex items-center justify-center text-xs text-gray-500">
        No activity data
      </div>
    );
  }

  return (
    <div className="w-full flex flex-col h-full min-h-[200px] justify-end">
      <div className="flex-1 min-h-[160px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 10, right: 0, left: 0, bottom: 0 }}>
            <defs>
              <linearGradient id="colorValue" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#e5a00d" stopOpacity={0.8}/>
                <stop offset="95%" stopColor="#e5a00d" stopOpacity={0}/>
              </linearGradient>
            </defs>
            <Tooltip 
               contentStyle={{ backgroundColor: '#1f2326', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px', color: '#fff' }}
               itemStyle={{ color: '#e5a00d' }}
               labelStyle={{ color: '#9ca3af' }}
            />
            <Area 
              type="monotone" 
              dataKey="value" 
              stroke="#e5a00d" 
              strokeWidth={3}
              fillOpacity={1} 
              fill="url(#colorValue)" 
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
      <div className="flex justify-between text-[10px] text-gray-400 mt-4 font-mono uppercase tracking-widest px-1">
        <span>6AM</span>
        <span>NOON</span>
        <span>6PM</span>
        <span>MIDNIGHT</span>
      </div>
    </div>
  );
};