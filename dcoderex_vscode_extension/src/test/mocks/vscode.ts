// Mock vscode module for unit testing

export interface Configuration {
  get<T>(section: string): T | undefined;
  get<T>(section: string, defaultValue: T): T;
  has(section: string): boolean;
  inspect<T>(section: string):
    | {
        defaultValue?: T;
        globalValue?: T;
        workspaceValue?: T;
        workspaceFolderValue?: T;
      }
    | undefined;
  update(
    section: string,
    value: any,
    configurationTarget?: number | boolean,
    overrideInLanguage?: boolean,
  ): Thenable<void>;
}

export interface WorkspaceConfiguration {
  get<T>(section: string): T | undefined;
  get<T>(section: string, defaultValue: T): T;
  has(section: string): boolean;
  inspect<T>(section: string):
    | {
        defaultValue?: T;
        globalValue?: T;
        workspaceValue?: T;
        workspaceFolderValue?: T;
      }
    | undefined;
  update(
    section: string,
    value: any,
    configurationTarget?: number | boolean,
    overrideInLanguage?: boolean,
  ): Thenable<void>;
}

export const workspace = {
  getConfiguration: (section: string): WorkspaceConfiguration => ({
    get: <T>(section: string, defaultValue?: T): T | undefined => defaultValue,
    has: () => false,
    inspect: () => undefined,
    update: async () => {},
  }),
  workspaceFolders: [],
  name: "test-workspace",
};

export const window = {
  createWebviewPanel: () => ({
    webview: {
      html: "",
      options: {},
      onDidReceiveMessage: () => ({ dispose: () => {} }),
      postMessage: () => Promise.resolve(true),
      asWebviewUri: (uri: any) => uri,
      cspSource: "vscode-resource:",
    },
    onDidDispose: () => ({ dispose: () => {} }),
    onDidChangeViewState: () => ({ dispose: () => {} }),
    reveal: () => {},
    dispose: () => {},
    title: "Test",
    viewType: "test",
    viewColumn: 1,
    visible: true,
    active: true,
    iconPath: undefined,
  }),
  registerWebviewPanelSerializer: () => {},
  showErrorMessage: () => {},
  showInformationMessage: () => {},
  showWarningMessage: () => {},
};

export const commands = {
  registerCommand: (command: string, callback: (...args: any[]) => any) => ({
    dispose: () => {},
  }),
  executeCommand: async () => {},
  getCommands: async () => [],
};

export const extensions = {
  getExtension: (id: string) => undefined,
  all: [],
};

export const Uri = {
  file: (path: string) => ({ fsPath: path, toString: () => `file://${path}` }),
  joinPath: (base: any, ...paths: string[]) => ({
    fsPath: `${base.fsPath}/${paths.join("/")}`,
    toString: () => `file://${base.fsPath}/${paths.join("/")}`,
  }),
  parse: (value: string) => ({ fsPath: value, toString: () => value }),
};

export const Disposable = {
  from: (...disposables: any[]) => ({ dispose: () => {} }),
};

export class EventEmitter<T> {
  private listeners: ((e: T) => void)[] = [];

  event(listener: (e: T) => void, thisArgs?: any, disposables?: any[]) {
    this.listeners.push(listener);
    return {
      dispose: () => {
        this.listeners = this.listeners.filter((l) => l !== listener);
      },
    };
  }

  fire(data: T) {
    this.listeners.forEach((l) => l(data));
  }

  dispose() {
    this.listeners = [];
  }
}

export const ConfigurationTarget = {
  Global: 1,
  Workspace: 2,
  WorkspaceFolder: 3,
};

export const ViewColumn = {
  Active: -1,
  Beside: -2,
  One: 1,
  Two: 2,
  Three: 3,
};

export const ThemeIcon = class {
  constructor(
    public id: string,
    public color?: any,
  ) {}
};

export const ThemeColor = class {
  constructor(public id: string) {}
};

export const StatusBarAlignment = {
  Left: 1,
  Right: 2,
};

export const LogLevel = {
  Off: 0,
  Trace: 1,
  Debug: 2,
  Info: 3,
  Warning: 4,
  Error: 5,
};

export const ExtensionMode = {
  Production: 1,
  Development: 2,
  Test: 3,
};

export const ExtensionKind = {
  UI: 1,
  Workspace: 2,
};

export const UIKind = {
  Desktop: 1,
  Web: 2,
};

export const env = {
  appName: "Code",
  appRoot: "/test",
  language: "en",
  machineId: "test-machine",
  sessionId: "test-session",
  uiKind: UIKind.Desktop,
};

export const SecretStorage = {
  get: async () => undefined,
  store: async () => {},
  delete: async () => {},
  onDidChange: new EventEmitter<any>().event,
};

export const Memento = {
  get: <T>(key: string, defaultValue?: T): T | undefined => defaultValue,
  update: async () => {},
  keys: () => [],
};

export const ExtensionContext = {
  subscriptions: [],
  workspaceState: Memento,
  globalState: Memento,
  secrets: SecretStorage,
  extensionUri: Uri.file("/test/extension"),
  extensionPath: "/test/extension",
  storagePath: "/test/storage",
  globalStoragePath: "/test/global-storage",
  logPath: "/test/logs",
  environmentVariableCollection: {
    get: () => undefined,
    forEach: () => {},
    replace: () => {},
    append: () => {},
    prepend: () => {},
    delete: () => {},
    clear: () => {},
    description: "",
    persistent: false,
  },
  languageModelAccessInformation: {
    onDidChange: new EventEmitter<void>().event,
    canSendRequest: () => true,
  },
  asAbsolutePath: (relativePath: string) => `/test/extension/${relativePath}`,
};

export default {
  workspace,
  window,
  commands,
  extensions,
  Uri,
  Disposable,
  EventEmitter,
  ConfigurationTarget,
  ViewColumn,
  ThemeIcon,
  ThemeColor,
  StatusBarAlignment,
  LogLevel,
  ExtensionMode,
  ExtensionKind,
  UIKind,
  env,
  SecretStorage,
  Memento,
  ExtensionContext,
};
