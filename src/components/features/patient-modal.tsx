import { useState, useEffect } from "react";
import { X, RotateCcw } from "lucide-react";
import { useAtom } from "jotai";
import { patientAtom } from "~/atoms/patient";
import { showPatientModalAtom, patientPresetAtom } from "~/atoms/simulation-settings";
import { generateNotRegisteredPatient } from "~/utils/generate-patient";
import { normalizeRut, validateRut } from "~/lib/rut";

const REGISTERED_DEFAULTS = {
  name: "Natalia Becerra Morales",
  rut: "87839572-7",
  email: "natalia@getgokei.com",
  phone_number: "+56 9 1234 5678",
};

export function PatientModal() {
  const [showModal, setShowModal] = useAtom(showPatientModalAtom);
  const [patient, setPatient] = useAtom(patientAtom);
  const [patientPreset] = useAtom(patientPresetAtom);

  const [draftName, setDraftName] = useState(patient.name);
  const [draftEmail, setDraftEmail] = useState(patient.email);
  const [draftRut, setDraftRut] = useState(patient.rut);
  const [draftPhone, setDraftPhone] = useState(patient.phone_number);
  const [rutTouched, setRutTouched] = useState(false);

  useEffect(() => {
    if (showModal) {
      setDraftName(patient.name);
      setDraftEmail(patient.email);
      setDraftRut(patient.rut);
      setDraftPhone(patient.phone_number);
      setRutTouched(false);
    }
  }, [showModal]);

  if (!showModal) return null;

  const rutValidation = validateRut(draftRut);
  const showRutError = rutTouched && !rutValidation.valid;

  const handleReset = () => {
    const defaults =
      patientPreset === "registered" ? REGISTERED_DEFAULTS : generateNotRegisteredPatient();
    setDraftName(defaults.name);
    setDraftEmail(defaults.email);
    setDraftRut(defaults.rut);
    setDraftPhone(defaults.phone_number);
    setRutTouched(false);
  };

  const handleSave = () => {
    setRutTouched(true);
    if (!rutValidation.valid) return;
    setPatient((prev) => ({
      ...prev,
      name: draftName,
      email: draftEmail,
      rut: normalizeRut(draftRut),
      phone_number: draftPhone,
    }));
    setShowModal(false);
  };

  const canSave = !rutTouched || rutValidation.valid;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm"
      onClick={() => setShowModal(false)}
    >
      <div
        className="flex max-h-[90vh] w-full max-w-md flex-col rounded-xl bg-white shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex flex-shrink-0 items-start justify-between border-b border-gray-100 px-6 py-5">
          <div>
            <h2 className="text-lg font-semibold text-gray-900">
              Simulación Paciente
            </h2>
            <p className="mt-0.5 text-sm text-gray-500">
              Aquí puedes configurar los datos del paciente que quieres simular
              en el flujo Skip Spot
            </p>
          </div>
          <button
            onClick={() => setShowModal(false)}
            className="ml-4 flex-shrink-0 rounded-lg p-1.5 text-gray-400 transition-colors hover:bg-gray-100 hover:text-gray-600"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Content */}
        <div className="flex flex-1 flex-col gap-5 overflow-y-auto px-6 py-5">
          {/* Name */}
          <section className="flex flex-col gap-1.5">
            <label
              htmlFor="patient-name"
              className="text-sm font-medium text-gray-700"
            >
              Nombre completo
            </label>
            <input
              id="patient-name"
              value={draftName}
              onChange={(e) => setDraftName(e.target.value)}
              placeholder="Nombre completo"
              className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm text-gray-900 placeholder-gray-400 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
            />
          </section>

          {/* RUT */}
          <section className="flex flex-col gap-1.5">
            <label
              htmlFor="patient-rut"
              className="text-sm font-medium text-gray-700"
            >
              RUT
            </label>
            <input
              id="patient-rut"
              value={draftRut}
              onChange={(e) => {
                setDraftRut(e.target.value);
                if (rutTouched) setRutTouched(false);
              }}
              onBlur={() => {
                if (draftRut.length > 4) setRutTouched(true);
              }}
              placeholder="12345678-9"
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
                Ejemplo: 12345678-9 o 12.345.678-9 (7 u 8 dígitos + dígito verificador)
              </p>
            )}
          </section>

          {/* Email */}
          <section className="flex flex-col gap-1.5">
            <label
              htmlFor="patient-email"
              className="text-sm font-medium text-gray-700"
            >
              Correo electrónico
            </label>
            <input
              id="patient-email"
              type="email"
              value={draftEmail}
              onChange={(e) => setDraftEmail(e.target.value)}
              placeholder="correo@ejemplo.com"
              className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm text-gray-900 placeholder-gray-400 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
            />
          </section>

          {/* Phone */}
          <section className="flex flex-col gap-1.5">
            <label
              htmlFor="patient-phone"
              className="text-sm font-medium text-gray-700"
            >
              Teléfono
            </label>
            <input
              id="patient-phone"
              value={draftPhone}
              onChange={(e) => setDraftPhone(e.target.value)}
              placeholder="+56 9 1234 5678"
              className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm text-gray-900 placeholder-gray-400 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
            />
          </section>
        </div>

        {/* Footer */}
        <div className="flex flex-shrink-0 items-center justify-between gap-2 border-t border-gray-100 px-6 py-4">
          <button
            onClick={handleReset}
            className="flex items-center gap-1.5 rounded-lg border border-gray-200 px-3 py-2 text-sm font-medium text-gray-600 transition-colors hover:bg-gray-50"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reestablecer
          </button>
          <div className="flex gap-2">
            <button
              onClick={() => setShowModal(false)}
              className="rounded-lg border border-gray-200 px-4 py-2 text-sm font-medium text-gray-600 transition-colors hover:bg-gray-50"
            >
              Cancelar
            </button>
            <button
              onClick={handleSave}
              disabled={!canSave}
              className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Guardar
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
