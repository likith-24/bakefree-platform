import { createContext, useContext } from "react";
export const CustomerAppContext = createContext(null);
export function useCustomerAppContext() {
  const context = useContext(CustomerAppContext);
  if (!context) {
    throw new Error(
      "Customer components must be rendered inside CustomerAppContext.",
    );
  }
  return context;
}
