import  { useState } from "react";
import {  Row, Space } from "antd";
import MySelect from "../../../Components/MySelect";
import MyDatePicker from "../../../Components/MyDatePicker";
import { useToast } from "../../../hooks/useToast.js";
import { v4 } from "uuid";
import MyDataTable from "../../../Components/MyDataTable";
import { CommonIcons } from "../../../Components/TableActions.jsx/TableActions";
import { downloadCSV } from "../../../Components/exportToCSV";
import ToolTipEllipses from "../../../Components/ToolTipEllipses";
import { imsAxios } from "../../../axiosInterceptor";
import MyButton from "../../../Components/MyButton";
import useTransferChallan from "../../Store/MaterialTransfer/RmTransferChallan/useTransferChallan.jsx";

export default function MaterialTransferReport({ type }) {
  const { showToast } = useToast();
  const [wise, setWise] = useState("datewise");
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchDateRange, setSearchDateRange] = useState("");
  const [rows, setRows] = useState([]);
  const [isValid, setIsValid] = useState(false);
  // B34 <-> AL challan (SF to SF only): 3-dot menu, challan column, create-challan modal
  const isSfToSf = type == "sftosf";
  const { actionColumn, challanColumn, challanModal, pdfLoading } =
    useTransferChallan(setRows);

  const wiseOptions = [{ text: "Date Wise", value: "datewise" }];
  const getRows = async () => {
    if(!searchDateRange || !wise) {
      setIsValid(true);
      return;
    }
    setIsValid(false);
    let link = "";
    if (type == "sftosf") {
      link = "/godown/report_rmsf_same";
    } else if (type = "sftorej") {
      link = "/godown/report_sf_rej";
    }
    setSearchLoading(true);
    const response = await imsAxios.post(link, {
      data: searchDateRange,
      wise: wise,
    });
    setSearchLoading(false);
    if (response.success) {
      let arr = response.data.map((row, index) => {
        return {
          ...row,
          id: v4(),
          index: index + 1,
        };
      });
      setRows(arr);
    } else {
      showToast(response.message?.msg || response.message, "error");
      setRows([]);
    }
  };
  const columns = [
    ...(isSfToSf ? [actionColumn] : []),
    { headerName: "Sr. No.", field: "index", width: 80 },
    { headerName: "Date", field: "date", flex: 1 },
    { headerName: "Part Code", field: "part", width: 80 },
    { headerName: "Cat Part Code", field: "cat_part", width: 120 },
    {
      headerName: "Component",
      field: "name",
      flex: 1,
      renderCell: ({ row }) => <ToolTipEllipses text={row.name} />,
    },
    { headerName: "Out Loc.", field: "out_location", flex: 1 },
    { headerName: "In Loc.", field: "in_location", flex: 1 },
    { headerName: "Weighted average rate", field: "weightedPurchaseRate", flex: 1 },
    { headerName: "Weighted total cost", field: "weightedTotalCost", flex: 1 },
    { headerName: "Qty", field: "qty", flex: 1 },
    { headerName: "UoM", field: "uom", flex: 1 },
    { headerName: "TXN ID", field: "transaction", flex: 1 },
    ...(isSfToSf ? [challanColumn] : []),
    { headerName: "Shifted By", field: "completed_by", flex: 1 },
    { headerName: "Remarks", field: "remark", flex: 1 },
  ];
  return (
    <div style={{ height: "100%", padding:10 }}>
      <Row
       
        justify="space-between"
      >
        <Space>
          <div style={{ width: 200 }}>
            <MySelect
              size={"default"}
              options={wiseOptions}
              defaultValue={wiseOptions.filter((o) => o.value === wise)[0]}
              onChange={setWise}
              value={wise}
              showError={isValid}
              message="Wise is required"
            />
          </div>
          <div style={{ width: 300 }}>
            {wise === "datewise" && (
              <MyDatePicker
                size="default"
                setDateRange={setSearchDateRange}
                dateRange={searchDateRange}
                value={searchDateRange}
                showError={isValid}
                message="Date Range is required"
              />
            )}{" "}
          </div>
          <MyButton
            variant="search"
            disabled={
              wise === "datewise" && searchDateRange === "" ? true : false
            }
            type="primary"
            loading={searchLoading}
            onClick={getRows}
            id="submit"
            // className="primary-button search-wise-btn"
          >
            Search
          </MyButton>
        </Space>

        <div className="right search-type">
          <CommonIcons
            action="downloadButton"
            onClick={() =>
              downloadCSV(
                rows,
                columns.filter((c) => c.field !== "actions"),
                `SF To ${type == "sftosf" ? "SF" : "REJ"} Report`
              )
            }
          />
        </div>
      </Row>
      <div style={{ height: "calc(100% - 50px)", marginTop: "10px" }}>
        <MyDataTable loading={searchLoading || pdfLoading} columns={columns} data={rows} />
      </div>
      {isSfToSf && challanModal}
    </div>
  );
}
