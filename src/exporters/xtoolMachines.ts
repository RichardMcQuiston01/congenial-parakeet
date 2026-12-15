/** One entry in the xTool machine picker (see docs/PLAN.md 5.3). */
export interface XtoolMachineOption {
  readonly id: string;
  readonly label: string;
  /** Key in unofficial-xcs-writer's `XTOOL_MACHINES`. */
  readonly machineKey: string;
  /** For modular machines (X1): the fitted laser module. */
  readonly laserModule?: string;
  /**
   * For dual-source machines: the source to use on anodized aluminum.
   * xTool calls the infrared/fiber/MOPA source `red` (the diode is `blue`).
   */
  readonly lightSource?: 'red';
}

/** The machines offered for `.xs` export, in picker order. */
export const XTOOL_MACHINE_OPTIONS: readonly XtoolMachineOption[] = [
  {
    id: 'f1-ultra',
    label: 'F1 Ultra',
    machineKey: 'F1 Ultra',
    lightSource: 'red',
  },
  { id: 'f2', label: 'F2', machineKey: 'F2', lightSource: 'red' },
  {
    id: 'f2-ultra-mopa',
    label: 'F2 Ultra MOPA',
    machineKey: 'F2 Ultra',
    lightSource: 'red',
  },
  { id: 'f2-ultra-uv', label: 'F2 Ultra UV', machineKey: 'F2 Ultra UV' },
  {
    id: 'x1-fiber',
    label: 'X1 – Fiber 30W',
    machineKey: 'X1',
    laserModule: 'Fiber 30W',
  },
  {
    id: 'x1-mopa',
    label: 'X1 – MOPA 60W',
    machineKey: 'X1',
    laserModule: 'MOPA 60W',
  },
  { id: 'x1-uv', label: 'X1 – UV 5W', machineKey: 'X1', laserModule: 'UV 5W' },
];

export const DEFAULT_XTOOL_MACHINE_ID = 'f2-ultra-mopa';

/** Looks up a picker entry, falling back to the default. */
export function getXtoolMachine(id: string): XtoolMachineOption {
  return (
    XTOOL_MACHINE_OPTIONS.find((machine) => machine.id === id) ??
    XTOOL_MACHINE_OPTIONS.find((m) => m.id === DEFAULT_XTOOL_MACHINE_ID)!
  );
}
