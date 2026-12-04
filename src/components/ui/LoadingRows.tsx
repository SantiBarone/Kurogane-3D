interface LoadingRowsProps {
  count?: number;
}

export function LoadingRows({ count = 3 }: LoadingRowsProps) {
  return (
    <div className="space-y-2">
      {Array.from({ length: count }, (_, idx) => (
        <div
          key={idx}
          className="h-11 bg-slate-800/40 rounded-lg animate-pulse"
        />
      ))}
    </div>
  );
}
