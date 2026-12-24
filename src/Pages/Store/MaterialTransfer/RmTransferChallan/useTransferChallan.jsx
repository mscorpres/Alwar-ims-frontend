import { useState } from "react";
import { Tag } from "antd";
import {
  CarFilled,
  DownloadOutlined,
  FileAddFilled,
  PrinterFilled,
} from "@ant-design/icons";
import { GridActionsCellItem } from "@mui/x-data-grid";
import { useNavigate } from "react-router-dom";
import { imsAxios } from "../../../../axiosInterceptor";
import { useToast } from "../../../../hooks/useToast.js";
import ChallanDetailsModal from "./ChallanDetailsModal.jsx";
import EditHsnModal from "./EditHsnModal.jsx";
import { eWayBillPath, getLocationSite } from "./challanUtils.js";
import { downloadChallan, printChallan } from "./ChallanActions.js";

/**
 * B34 <-> AL challan actions for report tables.
 *  source "TRANSFER" (RM to RM View Transaction): rows from /godown/report_rmsf_same
 *    { transaction, out_location, in_location, challan_eligible, challan_no, ewaybill_no, ewaybill_status }
 *  source "MR" (Material Requisition Request): rows from /transaction/viewApprovalStatus
 *    { transaction, challan_direction, challan_eligible, challan_no, ewaybill_no, ewaybill_status }
 *
 * Returns { actionColumn, challanColumn, challanModal, pdfLoading, setEditHsnFor }.
 * setEditHsnFor(challan_no) opens the Edit HSN modal (rendered inside challanModal).
 */
export default function useTransferChallan(setRows, { source = "TRANSFER" } = {}) {
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [challanFor, setChallanFor] = useState(null);
  const [editHsnFor, setEditHsnFor] = useState(null); // challan_no
  const [creating, setCreating] = useState(false);
  const [pdfLoading, setPdfLoading] = useState(false);

  const runPdf = async (fn, challanNo) => {
    try {
      setPdfLoading(true);
      await fn(challanNo);
    } catch (e) {
      showToast(e.message, "error");
    } finally {
      setPdfLoading(false);
    }
  };

  const createChallan = async (challan) => {
    try {
      setCreating(true);
      const response = await imsAxios.post("/rmTransferChallan/create", {
        transaction_id: challanFor.transaction,
        source,
        ...challan,
      });
      if (response?.success) {
        const { challan_no, transaction_id } = response.data;
        showToast(response.message, "success");
        // every row of this transaction now has the challan
        setRows((prev) =>
          prev.map((r) =>
            r.transaction === transaction_id
              ? { ...r, challan_no, ewaybill_status: "PENDING", ewaybill_no: "--" }
              : r,
          ),
        );
        setChallanFor(null);
      } else {
        showToast(response?.message, "error");
      }
    } catch (error) {
      showToast(error?.response?.data?.message || "Failed to create challan", "error");
    } finally {
      setCreating(false);
    }
  };

  const actionColumn = {
    field: "actions",
    type: "actions",
    headerName: "",
    width: 40,
    getActions: ({ row }) => {
      if (row.challan_no) {
        return [
          <GridActionsCellItem
            key="print"
            icon={<PrinterFilled />}
            label="Print Challan"
            onClick={() => runPdf(printChallan, row.challan_no)}
            showInMenu
          />,
          <GridActionsCellItem
            key="download"
            icon={<DownloadOutlined />}
            label="Download Challan"
            onClick={() => runPdf(downloadChallan, row.challan_no)}
            showInMenu
          />,
          <GridActionsCellItem
            key="eway"
            icon={<CarFilled />}
            label={
              row.ewaybill_status === "GENERATED"
                ? `E-Way Bill: ${row.ewaybill_no}`
                : "Generate E-Way Bill"
            }
            disabled={row.ewaybill_status === "GENERATED"}
            onClick={() => navigate(eWayBillPath(row.challan_no))}
            showInMenu
          />,
        ];
      }
      return [
        <GridActionsCellItem
          key="create"
          icon={<FileAddFilled />}
          label={row.challan_eligible ? "Create Challan" : "Challan not needed (same site)"}
          disabled={!row.challan_eligible}
          onClick={() => setChallanFor(row)}
          showInMenu
        />,
      ];
    },
  };

  const challanColumn = {
    field: "challan_no",
    headerName: "Challan",
    width: 170,
    renderCell: ({ row }) =>
      row.challan_no ? (
        <span>
          {row.challan_no}{" "}
          {row.ewaybill_status === "GENERATED" && <Tag color="green">EWB</Tag>}
        </span>
      ) : row.challan_eligible ? (
        <Tag color="orange">Pending</Tag>
      ) : (
        "--"
      ),
  };

  const challanModal = (
    <>
      <ChallanDetailsModal
        open={!!challanFor}
        directions={
          !challanFor
            ? []
            : challanFor.challan_direction
              ? challanFor.challan_direction.split(", ")
              : [`${getLocationSite(challanFor.out_location)} → ${getLocationSite(challanFor.in_location)}`]
        }
        transactionId={challanFor?.transaction}
        loading={creating}
        onCancel={() => setChallanFor(null)}
        onSubmit={createChallan}
      />
      <EditHsnModal challanNo={editHsnFor} onClose={() => setEditHsnFor(null)} />
    </>
  );

  return { actionColumn, challanColumn, challanModal, pdfLoading, setEditHsnFor };
}
