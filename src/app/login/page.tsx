import { getSafeReturnPath } from "@/lib/auth/redirect";
import LoginArtwork from "./login-artwork";
import LoginForm from "./login-form";

type LoginPageProps = {
  searchParams: Promise<{ next?: string | string[] }>;
};

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const params = await searchParams;
  const returnTo = getSafeReturnPath(params.next);

  return (
    <main className="login-page flex min-h-screen items-center justify-center bg-[#f7f8f5] p-4 md:grid md:grid-cols-2 md:items-stretch md:bg-white md:p-0">
      <LoginArtwork
        className="hidden min-h-screen md:block"
        image="login-panel.jpg"
      />
      <section className="w-full max-w-md overflow-hidden rounded-2xl bg-white shadow-xl md:flex md:min-h-screen md:max-w-none md:flex-col md:justify-center md:rounded-none md:shadow-none">
        <LoginArtwork
          className="aspect-[16/7] w-full md:hidden"
          image="login-banner.jpg"
        />
        <div className="flex w-full justify-center px-6 py-8 sm:px-8 md:px-10 md:py-12">
          <div className="w-full max-w-[300px]">
            <h1 className="text-3xl font-bold tracking-tight text-[#17251b]">
              Welcome back!
            </h1>
            <p className="mt-2 leading-6 text-slate-600">
              Log in with your school account to continue.
            </p>
            <LoginForm returnTo={returnTo} />
          </div>
        </div>
      </section>
    </main>
  );
}
