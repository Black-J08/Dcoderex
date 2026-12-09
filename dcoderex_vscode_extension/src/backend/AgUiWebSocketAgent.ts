import {
  AbstractAgent,
  RunAgentInput,
  BaseEvent,
  AgentSubscriber,
  RunAgentParameters,
  RunAgentResult,
  Message,
  State,
} from "@ag-ui/client";
import { Observable, Subject } from "rxjs";
import { ConnectionManager } from "./ConnectionManager";

/**
 * AG-UI Agent implementation using WebSocket transport.
 * Extends AbstractAgent to provide WebSocket-based communication with the backend.
 */
export class AgUiWebSocketAgent extends AbstractAgent {
  private connectionManager: ConnectionManager;
  private currentRunSubject: Subject<BaseEvent> | null = null;
  private currentRunId: string | null = null;

  constructor() {
    super();
    this.connectionManager = ConnectionManager.getInstance();
  }

  /**
   * Execute the agent via WebSocket.
   * Returns an Observable that emits AG-UI events from the backend.
   */
  public run(input: RunAgentInput): Observable<BaseEvent> {
    this.currentRunId = input.runId;
    this.currentRunSubject = new Subject<BaseEvent>();

    // Set up message handler for this run
    const onMessage = (event: BaseEvent) => {
      if (this.currentRunSubject) {
        this.currentRunSubject.next(event);
        // Complete on RUN_FINISHED or RUN_ERROR
        if (event.type === "RUN_FINISHED" || event.type === "RUN_ERROR") {
          this.currentRunSubject.complete();
          this.currentRunSubject = null;
          this.connectionManager.offMessage(onMessage);
        }
      }
    };
    this.connectionManager.onMessage(onMessage);

    // Send the RunAgentInput as the first message
    this.connectionManager.send(input);

    return this.currentRunSubject.asObservable();
  }

  /**
   * Prepare the RunAgentInput with threadId and messages.
   */
  protected override prepareRunAgentInput(
    parameters?: RunAgentParameters & { threadId?: string },
  ): RunAgentInput {
    // Don't call super - it generates UUID threadId
    // Build input manually to preserve our threadId format
    const input: RunAgentInput = {
      threadId: parameters?.threadId || `thread-${Date.now()}`,
      runId: parameters?.runId || `run-${Date.now()}`,
      messages: this.messages,
      context: parameters?.context || [],
      tools: parameters?.tools || [],
      forwardedProps: parameters?.forwardedProps || {},
    };
    return input;
  }

  /**
   * Abort the current run by sending CANCELLATION frame.
   */
  public override abortRun(): void {
    super.abortRun();
    if (this.currentRunId) {
      this.connectionManager.send({ type: "CANCELLATION" });
      if (this.currentRunSubject) {
        this.currentRunSubject.complete();
        this.currentRunSubject = null;
      }
    }
  }

  /**
   * Connect to the backend WebSocket.
   */
  public async connectToBackend(url: string): Promise<void> {
    await this.connectionManager.connect(url);
  }

  /**
   * Disconnect from the backend.
   */
  public disconnect(): void {
    this.connectionManager.disconnect();
  }

  /**
   * Check if connected to backend.
   */
  public isConnected(): boolean {
    return this.connectionManager.isConnected();
  }

  /**
   * Register status change callback.
   */
  public onStatusChange(
    callback: (
      status: "connecting" | "connected" | "disconnected" | "error",
    ) => void,
  ): void {
    this.connectionManager.onStatusChange(callback);
  }
}
