import { imsAxios } from "../../../../axiosInterceptor";
import printFunction, { downloadFunction } from "../../../../Components/printFunction";
import { challanToUrl } from "./challanUtils";

const fetchPdf = async (challanNo) => {
  const response = await imsAxios.post("/rmTransferChallan/print", {
    challan_no: challanNo,
  });
  if (!response?.success) throw new Error(response?.message || "Unable to print challan");
  const buffer = response?.data?.buffer;
  return buffer?.data ?? buffer;
};

export const printChallan = async (challanNo) => printFunction(await fetchPdf(challanNo));

export const downloadChallan = async (challanNo) =>
  downloadFunction(await fetchPdf(challanNo), `RM-CHALLAN-${challanToUrl(challanNo)}`);
