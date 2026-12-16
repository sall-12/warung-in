const SKELETON_COUNT = 10;

export default function ProductGridSkeleton() {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3 sm:gap-4">
      {Array.from({ length: SKELETON_COUNT }).map((_, idx) => (
        <div
          key={idx}
          className="border border-gray-200 rounded-md p-2.5 sm:p-4 bg-white animate-pulse"
        >
          <div className="h-24 sm:h-32 mb-3 bg-gray-100 rounded" />
          <div className="h-3.5 bg-gray-200 rounded w-3/4 mb-2" />
          <div className="h-4 bg-gray-200 rounded w-1/2 mb-3" />
          <div className="flex items-center justify-between pt-1">
            <div className="h-3 bg-gray-100 rounded w-14" />
            <div className="w-7 h-7 sm:w-8 sm:h-8 bg-gray-200 rounded-full" />
          </div>
        </div>
      ))}
    </div>
  );
}
