declare namespace chrome {
  export namespace runtime {
    export function sendMessage(
      message: any,
      responseCallback?: (response: any) => void
    ): void;
    export const onMessage: {
      addListener(
        callback: (
          message: any,
          sender: any,
          sendResponse: (response?: any) => void
        ) => void
      ): void;
    };
  }

  export namespace identity {
    export function getAuthToken(details: { interactive: boolean }): Promise<string>;
    export function removeCachedAuthToken(details: { token: string }): Promise<void>;
  }
}