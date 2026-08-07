import { useState } from "react";
import Link from "next/link";
import { useAtom, useSetAtom } from "jotai";
import { CalendarCheck, CreditCard, Shield, Info, Pencil } from "lucide-react";
import { env } from "~/env";
import ServiceSummary from "~/components/ui/service-summary";
import { patientAtom } from "~/atoms/patient";
import { showPatientModalAtom } from "~/atoms/simulation-settings";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "~/components/ui/tooltip";
import { type GokeiIsUserSubscribedResponse } from "~/types/gokei-spot";
import GokeiLogo from "~/assets/skip-logo-icon-purple.svg";
import Image from "next/image";
import { usePublicKey } from "~/hooks/use-public-key";

// Scheduling flow: the consultation is already paid, so there is nothing to
// charge here — just a confirmation of the patient's data plus the Spot
// authorization checkbox before opening the widget on /success.
const SchedulingConfirmation = () => {
  const [patient, setPatient] = useAtom(patientAtom);
  const setShowPatientModal = useSetAtom(showPatientModalAtom);
  const [isChecked, setIsChecked] = useState(false);
  const [tooltipOpen, setTooltipOpen] = useState(false);

  const handleCheckboxChange = () => {
    const newCheckedState = !isChecked;
    setIsChecked(newCheckedState);
    setPatient((prev) => ({ ...prev, wantsReimbursement: newCheckedState }));
  };

  const patientRows = [
    { label: "Nombre", value: patient.name },
    { label: "RUT", value: patient.rut },
    { label: "Correo electrónico", value: patient.email },
    { label: "Teléfono", value: patient.phone_number },
  ];

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
      <ServiceSummary />
      <div className="rounded-xl bg-white p-6 shadow-sm">
        <div className="mb-6 flex items-start justify-between">
          <h2 className="text-xl font-semibold text-gray-800">
            Confirma tus datos
          </h2>
          <button
            onClick={() => setShowPatientModal(true)}
            className="flex items-center gap-1.5 rounded-lg border border-gray-200 px-3 py-1.5 text-xs font-medium text-gray-600 transition-colors hover:border-gray-300 hover:bg-gray-50"
          >
            <Pencil className="h-3.5 w-3.5" />
            Editar
          </button>
        </div>
        <div className="mb-6 space-y-1">
          {patientRows.map(({ label, value }) => (
            <div
              key={label}
              className="flex justify-between border-b border-gray-100 py-3"
            >
              <span className="text-gray-600">{label}</span>
              <span className="font-medium text-gray-900">{value}</span>
            </div>
          ))}
        </div>

        <div className="mb-6">
          <label
            htmlFor="insurance-checkbox"
            className="mb-4 flex cursor-pointer items-start gap-3 rounded-xl border border-gray-200 p-4 transition hover:bg-gray-50 has-[:checked]:border-purple-500 has-[:checked]:bg-purple-50"
          >
            <input
              type="checkbox"
              id="insurance-checkbox"
              checked={isChecked}
              onChange={handleCheckboxChange}
              className="mt-6 h-4 w-4 flex-shrink-0 cursor-pointer accent-purple-600"
            />
            <div className="flex flex-col gap-1.5">
              <Image
                src={GokeiLogo as string}
                alt="Skip Logo"
                width={80}
                height={80}
                unoptimized
              />
              <span className="flex items-center gap-1 text-sm text-gray-600">
                Reembolsar automáticamente en mi isapre y seguro(s)
                <TooltipProvider delayDuration={100}>
                  <Tooltip open={tooltipOpen} onOpenChange={setTooltipOpen}>
                    <TooltipTrigger asChild>
                      <button
                        onClick={() => setTooltipOpen(!tooltipOpen)}
                        className="text-gray-400 hover:text-gray-600"
                      >
                        <Info className="h-4 w-4" />
                      </button>
                    </TooltipTrigger>
                    <TooltipContent>
                      <div className="max-w-sm">
                        <p className="text-sm">
                          Acepto el servicio de reembolsos de Skip, quienes me
                          informarán por email o WhatsApp el status de mi
                          reembolso.
                        </p>
                      </div>
                    </TooltipContent>
                  </Tooltip>
                </TooltipProvider>
              </span>
            </div>
          </label>
          <p className="-mt-2 mb-4 px-1 text-xs text-gray-500">
            Al activar este servicio aceptas los{" "}
            <Link
              href="https://www.getskip.ai/terminos-y-condiciones"
              target="_blank"
              className="font-medium text-purple-700 underline hover:text-purple-900"
            >
              Términos y Condiciones
            </Link>{" "}
            del servicio de Skip.
          </p>
        </div>

        <Link
          href="/success"
          className="flex w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-6 py-4 font-medium text-white transition-colors hover:bg-blue-700"
        >
          <CalendarCheck className="h-5 w-5" />
          Confirmar agendamiento
        </Link>
        <p className="mt-4 text-center text-sm text-gray-500">
          Al continuar, usted acepta nuestros Términos de Servicio y Política de
          Privacidad
        </p>
      </div>
    </div>
  );
};

export const Checkout = () => {
  const [patient, setPatient] = useAtom(patientAtom);
  const { publicKey, reimbursementFee, workflowType, cnplSkipCommissionPercent, consultaCosto } = usePublicKey();
  const [isChecked, setIsChecked] = useState(false);
  const [tooltipOpen, setTooltipOpen] = useState(false);
  const [commissionTooltipOpen, setCommissionTooltipOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isSubscribed, setIsSubscribed] = useState<boolean | undefined>(
    undefined,
  );

  const basePrice = consultaCosto;
  const platformFee = 5000;
  const isCnpl = workflowType === "cnpl";
  const isScheduling = workflowType === "scheduling";

  const cnplCommission = Math.round(basePrice * cnplSkipCommissionPercent / 100);
  // The commission is prorated into the charges: 30% with the first
  // installment, 70% with the second, same split as the consultation price.
  const cnplPayNow = Math.round((basePrice + cnplCommission) * 0.3);
  const cnplSecondInstallment = basePrice + cnplCommission - cnplPayNow;

  const calculateTotal = () => {
    let total = basePrice + platformFee;
    if (!isCnpl && isChecked && isSubscribed === false) {
      total += reimbursementFee;
    }
    return total;
  };

  const handleAapdCheckboxChange = () => {
    const newCheckedState = !isChecked;
    setIsChecked(newCheckedState);
    setPatient((prev) => ({ ...prev, wantsReimbursement: newCheckedState }));
  };

  const handleCheckboxChange = async () => {
    const newCheckedState = !isChecked;
    setIsChecked(newCheckedState);
    setPatient((prev) => ({ ...prev, wantsReimbursement: newCheckedState }));

    if (newCheckedState) {
      setIsLoading(true);
      try {
        const response = await fetch(
          `${env.NEXT_PUBLIC_GOKEI_API_URL}/is_user_subscribed?public_key=${publicKey}&rut=${patient.rut}`,
        );
        const data = (await response.json()) as GokeiIsUserSubscribedResponse;
        setIsSubscribed(data.is_subscribed);
      } catch (error) {
        console.error("Error checking subscription:", error);
        setIsSubscribed(false);
      } finally {
        setIsLoading(false);
      }
    } else {
      setIsSubscribed(undefined);
    }
  };

  const formatPrice = (price: number) => {
    return `$${price.toLocaleString("es-CL")}`;
  };

  if (isScheduling) return <SchedulingConfirmation />;

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
      <ServiceSummary />
      <div className="rounded-xl bg-white p-6 shadow-sm">
        <h2 className="mb-6 text-xl font-semibold text-gray-800">
          Detalles del Pago
        </h2>
        <div className="mb-6 space-y-4">
          {isCnpl && isChecked ? (
            <>
              <div className="flex justify-between border-b border-gray-100 py-2">
                <span className="text-sm text-gray-500">Precio consulta</span>
                <span className="text-sm text-gray-500">
                  {formatPrice(basePrice)}
                </span>
              </div>
              <div className="flex justify-between border-b border-gray-100 py-2">
                <span className="flex items-center gap-1 text-sm text-gray-500">
                  Comisión Skip
                  <TooltipProvider delayDuration={100}>
                    <Tooltip
                      open={commissionTooltipOpen}
                      onOpenChange={setCommissionTooltipOpen}
                    >
                      <TooltipTrigger asChild>
                        <button
                          type="button"
                          onClick={() =>
                            setCommissionTooltipOpen(!commissionTooltipOpen)
                          }
                          className="text-gray-400 hover:text-gray-600"
                          aria-label="Más información sobre la comisión Skip"
                        >
                          <Info className="h-3.5 w-3.5" />
                        </button>
                      </TooltipTrigger>
                      <TooltipContent>
                        <p className="max-w-64 text-sm">
                          La comisión se prorratea a los cobros. Es decir, 30%
                          se cobra en la primera cuota, 70% en la segunda
                          cuota, igual que el costo de la consulta.
                        </p>
                      </TooltipContent>
                    </Tooltip>
                  </TooltipProvider>
                </span>
                <span className="text-sm text-gray-500">
                  {formatPrice(cnplCommission)}
                </span>
              </div>
              <div className="flex justify-between border-b border-gray-100 py-2">
                <span className="text-sm text-gray-500">2da cuota (70%)</span>
                <span className="text-sm text-gray-500">
                  {formatPrice(cnplSecondInstallment)}
                </span>
              </div>
              <div className="flex justify-between py-3">
                <span className="font-bold text-gray-900">
                  Pagas ahora (30%)
                </span>
                <span className="font-bold text-gray-900">
                  {formatPrice(cnplPayNow)}
                </span>
              </div>
            </>
          ) : (
            <>
              <div className="flex justify-between border-b border-gray-100 py-3">
                <span className="text-gray-600">Costo de Consulta</span>
                <span className="font-medium">{formatPrice(basePrice)}</span>
              </div>
              <div className="flex justify-between border-b border-gray-100 py-3">
                <span className="text-gray-600">Cargo de Plataforma</span>
                <span className="font-medium">{formatPrice(platformFee)}</span>
              </div>
              {isChecked && (
                <div className="flex justify-between border-b border-gray-100 py-3">
                  <span className="text-gray-600">Servicio de Reembolso</span>
                  <span
                    className={`font-medium ${isLoading ? "animate-pulse rounded bg-gray-200 px-3" : ""}`}
                  >
                    {!isLoading &&
                      (isSubscribed ? (
                        <span className="text-nowrap text-green-600">
                          Gratis - Usuario Skip
                        </span>
                      ) : reimbursementFee === 0 ? (
                        <span className="text-nowrap text-green-600">
                          2 rendiciones gratis
                        </span>
                      ) : (
                        formatPrice(reimbursementFee)
                      ))}
                  </span>
                </div>
              )}
              <div className="flex justify-between py-3">
                <span className="font-medium text-gray-900">Total</span>
                <span
                  className={`text-lg font-semibold text-blue-600 ${isLoading ? "animate-pulse rounded bg-gray-200 px-3" : ""}`}
                >
                  {!isLoading && formatPrice(calculateTotal())}
                </span>
              </div>
            </>
          )}
        </div>

        <div className="mb-6">
          {isCnpl ? (
            <div className="mb-4">
              <label
                htmlFor="aapd-checkbox"
                className="flex cursor-pointer items-start gap-3 rounded-xl border border-gray-200 p-4 transition hover:bg-gray-50 has-[:checked]:border-purple-500 has-[:checked]:bg-purple-50"
              >
                <input
                  type="checkbox"
                  id="aapd-checkbox"
                  checked={isChecked}
                  onChange={handleAapdCheckboxChange}
                  className="mt-1 h-4 w-4 flex-shrink-0 cursor-pointer accent-purple-600"
                />
                <div className="flex flex-col gap-1.5">
                  <Image
                    src={GokeiLogo as string}
                    alt="Skip Logo"
                    width={80}
                    height={80}
                    unoptimized
                  />
                  <span className="text-sm font-medium text-gray-900">
                    Atiéndete Ahora y Paga Después
                  </span>
                  <span className="text-sm text-gray-600">
                    Paga solo el 30% ({formatPrice(cnplPayNow)}) ahora. El 70%
                    restante lo pagas cuando tu isapre o seguro te reembolse.
                  </span>
                </div>
              </label>
              <p className="mt-2 px-1 text-xs text-gray-500">
                Al activar este servicio aceptas los{" "}
                <Link
                  href="https://www.getskip.ai/terminos-y-condiciones"
                  target="_blank"
                  className="font-medium text-purple-700 underline hover:text-purple-900"
                >
                  Términos y Condiciones
                </Link>{" "}
                del servicio de Skip.
              </p>
            </div>
          ) : (
            <label
              htmlFor="insurance-checkbox"
              className="mb-4 flex cursor-pointer items-start gap-3 rounded-xl border border-gray-200 p-4 transition hover:bg-gray-50 has-[:checked]:border-purple-500 has-[:checked]:bg-purple-50"
            >
              <input
                type="checkbox"
                id="insurance-checkbox"
                checked={isChecked}
                onChange={handleCheckboxChange}
                className="mt-6 h-4 w-4 flex-shrink-0 cursor-pointer accent-purple-600"
              />
              <div className="flex flex-col gap-1.5">
                <Image
                  src={GokeiLogo as string}
                  alt="Skip Logo"
                  width={80}
                  height={80}
                  unoptimized
                />
                <span className="flex items-center gap-1 text-sm text-gray-600">
                  Reembolsar automáticamente en mi isapre y seguro(s)
                  <TooltipProvider delayDuration={100}>
                    <Tooltip open={tooltipOpen} onOpenChange={setTooltipOpen}>
                      <TooltipTrigger asChild>
                        <button
                          onClick={() => setTooltipOpen(!tooltipOpen)}
                          className="text-gray-400 hover:text-gray-600"
                        >
                          <Info className="h-4 w-4" />
                        </button>
                      </TooltipTrigger>
                      <TooltipContent>
                        <div className="max-w-sm">
                          <p className="text-sm">
                            Acepto el servicio de reembolsos de Skip, quienes me
                            informarán por email o WhatsApp el status de mi
                            reembolso.
                          </p>
                        </div>
                      </TooltipContent>
                    </Tooltip>
                  </TooltipProvider>
                </span>
              </div>
            </label>
          )}
          {!isCnpl && (
            <p className="-mt-2 mb-4 px-1 text-xs text-gray-500">
              Al activar este servicio aceptas los{" "}
              <Link
                href="https://www.getskip.ai/terminos-y-condiciones"
                target="_blank"
                className="font-medium text-purple-700 underline hover:text-purple-900"
              >
                Términos y Condiciones
              </Link>{" "}
              del servicio de Skip.
            </p>
          )}

          <div className="rounded-lg bg-gray-50 p-4">
            <div className="flex items-center gap-2 text-sm text-gray-600">
              <Shield className="h-4 w-4 text-green-500" />
              Su pago está protegido y encriptado
            </div>
          </div>
        </div>

        <Link
          href="/success"
          className="flex w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-6 py-4 font-medium text-white transition-colors hover:bg-blue-700"
        >
          <CreditCard className="h-5 w-5" />
          Completar Pago
        </Link>
        <p className="mt-4 text-center text-sm text-gray-500">
          Al continuar, usted acepta nuestros Términos de Servicio y Política de
          Privacidad
        </p>
      </div>
    </div>
  );
};

export default Checkout;
