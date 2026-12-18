export function AdminAccessDenied() {
  return (
    <div className="rounded-2xl border border-amber/25 bg-amber/[0.05] p-10 text-center">
      <p className="text-3xl mb-3">🔒</p>
      <h2 className="text-lg font-extrabold">دسترسی به این بخش مجاز نیست</h2>
      <p className="text-sm text-muted leading-7 mt-2">نقش فعلی شما اجازه مشاهده این صفحه را ندارد. برای دریافت دسترسی با مدیر ارشد تماس بگیرید.</p>
    </div>
  );
}
