import { isEnvBrowser } from './misc';

export const NUI_CALLBACK_EVENT = 'nui-callback';

export interface NuiCallback {
  eventName: string;
  data?: unknown;
}

/**
 * Simple wrapper around fetch API tailored for CEF/NUI use. This abstraction
 * can be extended to include AbortController if needed or if the response isn't
 * JSON. Tailor it to your needs.
 *
 * @param eventName - The endpoint eventname to target
 * @param data - Data you wish to send in the NUI Callback
 * @param mockData - Mock data to be returned if in the browser
 *
 * @return returnData - A promise for the data sent back by the NuiCallbacks CB argument
 */

export async function fetchNui<T = any>(eventName: string, data?: any, mockData?: T): Promise<T> {
  const options = {
    method: 'post',
    headers: {
      'Content-Type': 'application/json; charset=UTF-8',
    },
    body: JSON.stringify(data),
  };

  // There is no game to answer in a browser: tell the dev panel instead
  if (isEnvBrowser()) {
    const detail: NuiCallback = { eventName, data };
    window.dispatchEvent(new CustomEvent(NUI_CALLBACK_EVENT, { detail }));
    return mockData as T;
  }

  const resourceName = (window as any).GetParentResourceName
    ? (window as any).GetParentResourceName()
    : 'nui-frame-app';

  const resp = await fetch(`https://${resourceName}/${eventName}`, options);

  const respFormatted = await resp.json();

  return respFormatted;
}
