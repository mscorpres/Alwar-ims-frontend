import React, { useState } from "react";
import { Button, Col, Input, Row, Select, Tag } from "antd";
import MyDataTable from "../../../../Components/MyDataTable";
import MyDatePicker from "../../../../Components/MyDatePicker";
import ToolTipEllipses from "../../../../Components/ToolTipEllipses";
import { imsAxios } from "../../../../axiosInterceptor";
import { useToast } from "../../../../hooks/useToast.js";

/** RM -> RM transfer challans (B34 <-> AL): list only. Create / print / e-way bill are in View Transaction (3-dot menu). */
export default function RmTransferChallanList() {
  const { showToast } = useToast();
  const [searchBy, setSearchBy] = useState("date");
  const [dateRange, setDateRange] = useState("");
  const [challanNo, setChallanNo] = useState("");
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(false);

  const fetchList = async () => {
    if (searchBy === "challan" && !challanNo.trim()) {
      return showToast("Please enter a challan no.", "error");
    }
    try {
      setLoading(true);
      const response = await imsAxios.post(
        "/rmTransferChallan/list",
        searchBy === "date" ? { date: dateRange } : { challan_no: challanNo.trim() },
      );
      if (response?.success) {
        setRows((response.data || []).map((r, i) => ({ id: i + 1, ...r })));
      } else {
        setRows([]);
        showToast(response?.message, "error");
      }
    } catch (error) {
      setRows([]);
      showToast(error?.response?.data?.message || "Failed to fetch challans", "error");
    } finally {
      setLoading(false);
    }
  };

  const columns = [
    { field: "id", headerName: "#", width: 50 },
    {
      field: "challan_no",
      headerName: "Challan No.",
      width: 170,
      renderCell: ({ row }) => <ToolTipEllipses text={row.challan_no} copy />,
    },
    {
      field: "transaction_id",
      headerName: "Transaction ID",
      width: 170,
      renderCell: ({ row }) => <ToolTipEllipses text={row.transaction_id} copy />,
    },
    { field: "source", headerName: "Source", width: 90 },
    { field: "direction", headerName: "Direction", width: 110 },
    { field: "from_location", headerName: "Pick Loc", width: 130 },
    {
      field: "to_location",
      headerName: "Drop Loc",
      width: 150,
      renderCell: ({ row }) => <ToolTipEllipses text={row.to_location} />,
    },
    { field: "items", headerName: "Items", width: 70 },
    { field: "total_value", headerName: "Value", width: 110 },
    { field: "vehicle_no", headerName: "Vehicle", width: 120 },
    {
      field: "ewaybill_no",
      headerName: "E-Way Bill",
      width: 150,
      renderCell: ({ row }) =>
        row.ewaybill_status === "GENERATED" ? (
          <ToolTipEllipses text={row.ewaybill_no} copy />
        ) : (
          <Tag color="orange">Pending</Tag>
        ),
    },
    { field: "insert_dt", headerName: "Created", width: 140 },
    { field: "insert_by", headerName: "Created By", width: 130 },
  ];

  return (
    <div style={{ height: "calc(100vh - 160px)", padding: 10 }}>
      <Row gutter={8} style={{ marginBottom: 10 }}>
        <Col span={4}>
          <Select
            style={{ width: "100%" }}
            value={searchBy}
            onChange={setSearchBy}
            options={[
              { label: "Date Wise", value: "date" },
              { label: "Challan No.", value: "challan" },
            ]}
          />
        </Col>
        <Col span={6}>
          {searchBy === "date" ? (
            <MyDatePicker setDateRange={setDateRange} size="default" />
          ) : (
            <Input
              placeholder="Challan No."
              value={challanNo}
              onChange={(e) => setChallanNo(e.target.value)}
              onPressEnter={fetchList}
            />
          )}
        </Col>
        <Col>
          <Button type="primary" onClick={fetchList} loading={loading}>
            Fetch
          </Button>
        </Col>
      </Row>
      <div style={{ height: "calc(100% - 50px)" }}>
        <MyDataTable loading={loading} data={rows} columns={columns} />
      </div>
    </div>
  );
}
