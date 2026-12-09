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
    <main className="flex min-h-screen w-full flex-col bg-white md:grid md:h-screen md:min-h-0 md:grid-cols-2 md:overflow-hidden">
      <LoginArtwork
        alt="TigerOrgs logo above the Naga College Foundation campus building"
        className="hidden h-full md:block"
        image="login-panel.jpg"
      />
      <section className="w-full bg-white md:flex md:h-full md:flex-col md:justify-center">
        <LoginArtwork
          alt="TigerOrgs tiger logo and slogan on a green background"
          className="aspect-[4/3] w-full md:hidden"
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
