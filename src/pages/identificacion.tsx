import { useState } from "react";
import Head from "next/head";
import Link from "next/link";
import { useRouter } from "next/router";
import { useAtom } from "jotai";
import { ArrowLeft, ArrowRight, IdCard } from "lucide-react";
import { Navbar } from "~/components/layout/navbar";
import { patientAtom } from "~/atoms/patient";
import { normalizeRut, validateRut } from "~/lib/rut";

// Only linked from the scheduling flow: identifies the patient by RUT before
// the checkout. No flow guard on purpose — atomWithStorage hydrates after the
// first render, so a redirect here would misfire.
export default function Identificacion() {
  const router = useRouter();
  const [patient, setPatient] = useAtom(patientAtom);

  const [draftRut, setDraftRut] = useState(patient.rut);
  const [rutTouched, setRutTouched] = useState(false);

  const rutValidation = validateRut(draftRut);
  const showRutError = rutTouched && !rutValidation.valid;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setRutTouched(true);
    if (!rutValidation.valid) return;
    setPatient((prev) => ({ ...prev, rut: normalizeRut(draftRut) }));
    void router.push("/checkout");
  };

  return (
    <>
      <Head>
        <title>Identificación | Centro Médico Telehealth</title>
        <link rel="icon" href="/favicon.ico" />
      </Head>
      <main className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-50">
        <Navbar />
        <div className="mx-auto max-w-md px-4 py-12">
          <Link
            href="/"
            className="mb-6 inline-flex items-center gap-1.5 text-sm font-medium text-blue-600 transition-colors hover:text-blue-800"
          >
            <ArrowLeft className="h-4 w-4" />
            Volver a las horas disponibles
          </Link>
          <form
            onSubmit={handleSubmit}
            className="rounded-xl bg-white p-6 shadow-sm"
          >
            <div className="mb-6 flex items-start gap-3">
              <span className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
                <IdCard className="h-5 w-5" />
              </span>
              <div>
                <h1 className="text-xl font-semibold text-gray-900">
                  Identifícate
                </h1>
                <p className="mt-0.5 text-sm text-gray-500">
                  Ingresa tu RUT para continuar con el agendamiento de tu hora.
                </p>
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="identification-rut"
                className="text-sm font-medium text-gray-700"
              >
                RUT
              </label>
              <input
                id="identification-rut"
                value={draftRut}
                onChange={(e) => {
                  setDraftRut(e.target.value);
                  if (rutTouched) setRutTouched(false);
                }}
                onBlur={() => {
                  if (draftRut.length > 4) setRutTouched(true);
                }}
                placeholder="12345678-9"
                autoFocus
                className={`w-full rounded-lg border px-3 py-2 text-sm text-gray-900 placeholder-gray-400 outline-none transition focus:ring-2 ${
                  showRutError
                    ? "border-red-400 focus:border-red-500 focus:ring-red-500/20"
                    : "border-gray-200 focus:border-blue-500 focus:ring-blue-500/20"
                }`}
              />
              {showRutError ? (
                <p className="text-xs text-red-500">{rutValidation.error}</p>
              ) : (
                <p className="text-xs text-gray-400">
                  Ejemplo: 12345678-9 o 12.345.678-9 (7 u 8 dígitos + dígito
                  verificador)
                </p>
              )}
            </div>

            <button
              type="submit"
              className="mt-6 flex w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-6 py-3 font-medium text-white transition-colors hover:bg-blue-700"
            >
              Continuar
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>
        </div>
      </main>
    </>
  );
}
