import { useState, useEffect, useCallback } from "react";
import { Col, Drawer, Form, Modal, Row } from "antd";
import { imsAxios } from "../../../../../axiosInterceptor";
import VBTHeaders from "./VBTHeaders";
import { useToast } from "../../../../../hooks/useToast.js";
import NavFooter from "../../../../../Components/NavFooter";
import validateResponse from "../../../../../Components/validateResponse";
import Loading from "../../../../../Components/Loading";
import SingleComponent from "./SingleProduct";

function applyRoundOffToLast(amounts, roundOffSign, roundOffValue) {
  if (amounts.length === 0) return amounts;
  const last = +Number(amounts[amounts.length - 1]);
  const adjustment = +Number(roundOffValue.toString());
  const sign = roundOffSign.toString();
  const adjusted =
    sign === "+" ? last + adjustment : sign === "-" ? last - adjustment : last;
  return [...amounts.slice(0, -1), adjusted];
}

const isFgModule = (moduleApiUrl) =>
  moduleApiUrl === "vbt08" || moduleApiUrl === "vbt09";

const isVbt01StyleModule = (moduleApiUrl) =>
  moduleApiUrl === "vbt01" || isFgModule(moduleApiUrl);

const getPurchaseGlCodeValue = (purchaseGLCode, apiUrl) => {
  const glEntry = Array.isArray(purchaseGLCode)
    ? purchaseGLCode[0]
    : purchaseGLCode;
  if (glEntry?.key != null && String(glEntry.key).trim() !== "") {
    return glEntry.key;
  }
  if (isVbt01StyleModule(apiUrl)) return "TP821753548513";
  if (apiUrl === "vbt06") return "TP672531876660";
  return "";
};

const getPurchaseGlOptions = (rows = []) =>
  Array.from(
    new Map(
      rows
        .flatMap((row) =>
          Array.isArray(row.purchaseGLCode) ? row.purchaseGLCode : [],
        )
        .filter((gl) => gl?.key != null && String(gl.key).trim() !== "")
        .map((gl) => [gl.key, { text: gl.name ?? gl.key, value: gl.key }]),
    ).values(),
  );

function VBT01Report({
  editingVBT,
  setEditingVBT,
  apiUrl,
  editVbtDrawer,
  setEditVbtDrawer,
  editVbtType,
}) {
  const { showToast } = useToast();
  const [Vbt01] = Form.useForm();
  const [vbtComponent, setVbtComponent] = useState([]);
  const [taxDetails, setTaxDetails] = useState([]);
  const [roundOffSign, setRoundOffSign] = useState("+");
  const [roundOffValue, setRoundOffValue] = useState(0);
  const [tdsArray, setTdsArray] = useState([]);
  const [allTdsOptions, setAllTdsOptions] = useState([]);
  const [glCodes, setGlCodes] = useState([]);
  const [loading, setLoading] = useState(false);
  const [editVBTCode, setEditVBTCode] = useState([]);
  const [isCreate, setIsCreate] = useState(false);
  const [editApiUrl, setEditApiUrl] = useState("");
  const [freightGlOptions, setFreightGlOptions] = useState([]);
  const [glstate, setglState] = useState([]);
  const [billam, setBillam] = useState([]);
  const [lastRateArr, setLastRateArr] = useState([]);
  const [isValid, setIsValid] = useState(false);

  const components = Form.useWatch("components", {
    form: Vbt01,
    preserve: true,
  });
  const backFunction = () => {
    if (editingVBT) {
      setEditingVBT(null);
      setIsCreate(false);
    } else {
      setEditVbtDrawer(null);
    }
    resetForm();
    setRoundOffSign("+");
    setRoundOffValue(0);
    setIsValid(false);
  };
  const checkInvoice = async (checkInvoiceId, vendorCode) => {
    const res = await imsAxios.get(
      `/tally/vbt/checkInvoice?vbtInvoiceNo=${checkInvoiceId}&vendor=${vendorCode}`,
    );
    if (res.success) {
      let arr = res.data;
      if (arr.checkInvoice) {
        Modal.confirm({
          okText: "Continue",
          cancelText: "Go Back",
          title:
            "Invoice of this vbt has already been created, Are you sure you want to continue?",
          onOk() {},
          onCancel() {
            setEditingVBT(null);
          },
        });
      } else {
        showToast(res.data?.message, "error");
      }
    }
  };
  //edit vbt fn
  const getEditVbtDetails = async (vbtCode) => {
    setLoading(true);
    try {
      const response = await imsAxios.get(
        `/tally/vbt/getData?vbtKey=${vbtCode}`,
      );
      const { data } = response;
      if (!Array.isArray(data) || data.length === 0) {
        showToast(response.message || "Failed to fetch VBT details", "error");
        return;
      }
      getGl();

      const arr = data.map((row) => ({
        ...row,
        tdsAssValue: row.tdsAssValue,
        venAmmount: row.venAmmount,
        poNumber: row.poNumber,
        projectID: row.projectID,
        partCode: row.part?.partCode,
        partName: row.part?.partName,
        glName: row.tds?.tdsName,
        tds_gl_code: row?.tds?.tdsGlKey,
        tdsName: {
          label: row.tds?.tdsName,
          value: row?.tds?.tdsKey,
        },
        tds_key: row?.tds?.tdsKey,
        tdsPercent: row?.tds?.tdsPercent,
        tdsAmount: row.tdsAmount,
        gstType: row.gstType === "L" ? "L" : "I",
        insertDate: row.insertDate,
        insertBy: row.insertBy,
        roundOffSigns: row.roundOffSign,
        roundOffValue: row.roundOffValue,
        purchase_gl: row?.purchase_gl,
        billAmm: row?.taxableValue,
      }));
      setEditVBTCode(arr);
      setVbtComponent(arr);
      Vbt01.setFieldValue("components", arr);
    } catch (error) {
      showToast(error?.message || "Failed to fetch VBT details", "error");
    } finally {
      setLoading(false);
    }
  };
  const getVBTDetail = async (minIdArr) => {
    setLoading(true);

    let link;
    const type = minIdArr?.[0]?.type;
    const typeQuery =
      type != null && String(type).trim() !== ""
        ? `?type=${encodeURIComponent(type)}`
        : "";
    const moduleApiUrl = editVbtDrawer
      ? getApiUrl(editVbtDrawer, editVbtType)
      : apiUrl;
   
    const fetchEndpoint =
      isFgModule(moduleApiUrl)
        ? "fetch_multi_fg_min_data"
        : "fetch_multi_min_data";
    link = `/tally/${moduleApiUrl}/${fetchEndpoint}${typeQuery}`;

    const payload = isVbt01StyleModule(moduleApiUrl)
      ? {
          ...(isFgModule(moduleApiUrl) && {
            vbt_type: moduleApiUrl.toUpperCase(),
          }),
          data: minIdArr.map((row) => {
            return {
              minTxn: row?.transaction ?? row.min_transaction,
              type: row.type,
            };
          }),
        }
      : {
          mins: minIdArr.map((row) => row?.transaction ?? row.min_transaction),
        };
    const response = await imsAxios.post(link, payload);

    if (response.success) {
      const data = response?.data;
      setVbtComponent(response.data);
      const arr = response.data.map((row) => ({
        ...row,
        minId: row.transaction ?? row.min_transaction,
        poNumber: row.poNumber,
        projectID: row.projectID,
        partCode: row.itemCode,
        partName: row.itemName,
        vbtBillQty: row.qty,
        vbtInQty: row.qty,
        taxableValue: row.value,
        vbtInRate: row.rate,
        hsnCode: row.hsnCode,
        gstRate: row.gstRate,
        cgstAmount: row.cgst,
        sgstAmount: row.sgst,
        igstAmount: row.igst,
        venAddress: row.venAddress,
        ven_name: row.venName,

        tdsName: {
          label: row.ven_tds?.tds_name,
          value: row?.ven_tds?.tds_key,
        },
        unit: row.uom,

        gstType: row.gstType === "L" ? "L" : "I",

        cgst: "TP274965899340",
        sgst: "TP385675494002",
        igst: "TP486973272469",
        glCodeValue: getPurchaseGlCodeValue(row.purchaseGLCode, apiUrl),
        glCode: glCodes,
        freight: "(Freight Inward)800105",
        freightAmount: 0,
      }));
      getGl(getPurchaseGlOptions(data));
      const venTds = data[0]?.tds ? [...data[0].tds] : [];
      venTds.push({
        ladger_name: "--",
        ledger_key: "--",
        tds_code: "--",
        tds_key: "--",
        tds_name: "--",
        tds_gl_code: "--",
        tds_percent: "0",
      });
      setAllTdsOptions(venTds);
      setTdsArray(
        venTds.map((r) => ({
          text: r.tds_name,
          value: r.tds_key,
        })),
      );
      Vbt01.setFieldValue("components", arr);
      const partCodeArr = arr.map((row) => row.itemCode);
      if (arr[0]?.venCode) {
        getLastPrice(arr[0]?.venCode, partCodeArr);
      }
      if (arr[0].invoiceId && arr[0].venCode) {
        checkInvoice(arr[0].invoiceId, arr[0].venCode);
      }
    } else {
      showToast(response.message?.msg || response.message, "error");
      setEditingVBT(null);
    }
    setLoading(false);
  };

  const getGstGlOptions = useCallback(async () => {
    const response = await imsAxios.get("/tally/vbt/fetch_gst_ledger");
    const { data } = response;
    if (data) {
      if (data[0]) {
        let arr = data.map((row) => ({ value: row.id, text: row.text }));
        setglState(arr);
      }
    }
  }, []);

  const getFreightGlOptions = async (vbtCode) => {
    try {
      const response = await imsAxios.post("/tally/vbt/fetch_freight_group", {
        search: vbtCode,
      });
      const { data } = response;
      let arr = [];
      if (data.length > 0) {
        arr = data.map((row) => ({
          value: row.id,
          text: row.text,
        }));
        setFreightGlOptions(arr);
      }
    } catch (error) {
      showToast("Some error occured while fetching freight Gls", "error");
    }
  };

  const getGl = useCallback(
    async (extraOptions = []) => {
      let link;
      if (editVbtDrawer) {
        let apiLink = getApiUrl(editVbtDrawer, editVbtType);
        setEditApiUrl(apiLink);
        link = `/tally/vbt/vbtGlOptions?type=${encodeURIComponent(editVbtType ?? "")}`;
      } else {
        link = `/tally/${apiUrl}/${apiUrl}_gl_options`;
      }
      const options = Array.isArray(extraOptions) ? extraOptions : [];
      const response = await imsAxios.get(link);

      const rows = Array.isArray(response?.data) ? response.data : [];
      const arr = rows.map((d) => ({
        text: d.text,
        value: d.id,
      }));
      // Keep GLs that came with the MIN rows (purchaseGLCode) selectable.
      options.forEach((option) => {
        if (!arr.some((item) => item.value === option.value)) {
          arr.push(option);
        }
      });
      if (arr.length > 0) {
        setGlCodes(arr);
      }
    },
    [editVbtDrawer, apiUrl, editVbtType],
  );

  const showCofirmModal = async () => {
    try {
      await Vbt01.validateFields();
    } catch (error) {
      setIsValid(true);
      const firstError = error?.errorFields?.[0];
      showToast(
        firstError?.errors?.find(Boolean) ||
          "Please fill all the required fields",
        "error",
      );
      if (firstError) Vbt01.scrollToField(firstError.name, { block: "center" });
      return;
    }
    setIsValid(false);

    Modal.confirm({
      okText: "Save",
      title: isCreate
        ? "Are you sure you want to add this VBT"
        : "Are you sure you want to submit the Edited details",
      content: isCreate
        ? "Please make sure that the values are correct."
        : "Please make sure that the values are correct, This process is irreversible",
      onOk() {
        submitFunction();
      },
    });
  };
  // sumbit for both the edot and create fn
  const submitFunction = async () => {
    let values;
    try {
      values = await Vbt01.validateFields();
    } catch (error) {
      setIsValid(true);
      return;
    }
    setIsValid(false);
    if (isCreate) {
      const roundarr = values.components.map(
        (component) => component.venAmmount,
      );
      const modifiedArray = applyRoundOffToLast(
        roundarr,
        roundOffSign,
        roundOffValue,
      );

      let finalObj = {
        bill_amount: values.billAmmount,
        bill_qty: values.components.map((component) => component.vbtBillQty),
        cgst_gl: values.components.map((component) =>
          component?.gstType === "L"
            ? component.cgst.value
              ? component.cgst.value
              : component.cgst
            : "--",
        ),
        cgsts: values.components.map((component) => component.cgstAmount),
        comment: values.comment,
        component: values.components.map((component) => component.partName),
        eff_date: values.effectiveDate,
        freight: values.components.map((component) => component.freightAmount),
        g_l_codes: values.components.map((component) =>
          component?.glCodeValue && component.glCodeValue?.key
            ? component.glCodeValue.value
            : component.glCodeValue,
        ),
        gst_ass_vals: values.components.map(
          (component) => component.gstAssValue,
        ),

        hsn_code: values.components.map((component) => component.hsnCode),
        igst_gl: values.components.map((component) =>
          component?.gstType === "I"
            ? component.igst.value
              ? component.igst.value
              : component.igst
            : "--",
        ),
        igsts: values.components.map((component) => component.igstAmount),
        in_gst_types: values.components.map((component) => component.gstType),
        in_qtys: values.components.map((component) => component.vbtInQty),
        in_rates: values.components.map((component) => component.vbtInRate),
        invoice_date: values.invoiceDate,
        invoice_no: values.invoiceNo,
        item_description: values.components.map(
          (component) => component.itemDescription,
        ),
        min_key: values.components.map((component) => component.minId),
        part_code: values.components.map((component) => component.partCode),
        sgst_gl: values.components.map((component) =>
          component?.gstType === "L"
            ? component.sgst.value
              ? component.sgst.value
              : component.sgst
            : "--",
        ),
        sgsts: values.components.map((component) => component.sgstAmount),

        taxable_values: values.components.map(
          (component) => component.taxableValue,
        ),
        tds_amounts: values.components.map((component) => component.tdsAmount),
        tds_ass_vals: values.components.map(
          (component) => component.tdsAssValue ?? "--",
        ),
        tds_codes: values.components.map(
          (component) => component.tds_key ?? "--",
        ),
        tds_gl_code: values.components.map(
          (component) => component.tds_gl_code ?? "--",
        ),
        vbp_gst_rate: values.components.map((component) => component.gstRate),
        vbt_gstin: values.gst,
        acknowledgeIRN: values.ackNum,
        ven_address: values.venAddress,
        ven_amounts: modifiedArray,

        ven_code: values.components[0]?.venCode,
        cifValue: values.components.map((component) => component.cifValue),
        cifPrice: values.components.map((component) => component.cifPrice),
        inrPrice: values.components.map((component) => component.inrPrice),
      };
      const finalData = {
        ...finalObj,
        ...(isFgModule(apiUrl) && { vbt_type: apiUrl.toUpperCase() }),
        round_type: roundOffSign.toString(),
        round_value: roundOffValue.toString(),
      };
      const typeFromEditing =
        Array.isArray(editingVBT) && editingVBT.length > 0
          ? editingVBT[0]?.type
          : undefined;
      const typeFromComponent = values.components?.[0]?.type;
      const typeParam = typeFromEditing || typeFromComponent || "";

      addVbt(finalData, typeParam);
    } else {
      const roundarr = values.components.map(
        (component) => component.venAmmount,
      );
      const editmodifiedArray = applyRoundOffToLast(
        roundarr,
        roundOffSign,
        roundOffValue,
      );

      let finalObj = {
        bill_amount: values.billAmmount,
        bill_qty: values.components.map((component) => component.vbtBillQty),
        cgst_gl: values.components.map((component) =>
          component?.gstType === "L" ? (component.cgst?.value ?? "--") : "--",
        ),
        cgsts: values.components.map((component) => component.cgstAmount),
        comment: values.comment,
        component: values.components.map((component) => component.partName),
        eff_date: values.effectiveDate,
        freight: values.components.map((component) => component.freightAmount),
        g_l_codes: values.components.map(
          (component) => component.purchase_gl?.value ?? "--",
        ),
        gst_ass_vals: values.components.map(
          (component) => component.gstAssValue,
        ),
        hsn_code: values.components.map((component) => component.hsnCode),
        igst_gl: values.components.map((component) =>
          component?.gstType === "I" ? (component.igst?.value ?? "--") : "--",
        ),
        igsts: values.components.map((component) => component.igstAmount),
        in_gst_types: values.components.map((component) => component.gstType),
        in_qtys: values.components.map((component) => component.vbtInQty),
        in_rates: values.components.map((component) => component.vbtInRate),
        invoice_date: values.invoiceDate,
        invoice_no: values.invoiceNo,
        item_description: values.components.map(
          (component) => component.itemDescription,
        ),
        min_key: values.components.map((component) => component.minId),
        part_code: values.components.map((component) => component.partCode),
        sgst_gl: values.components.map((component) =>
          component?.gstType === "L" ? (component.sgst?.value ?? "--") : "--",
        ),
        sgsts: values.components.map((component) => component.sgstAmount),
        taxable_values: values.components.map(
          (component) => component.taxableValue,
        ),
        tds_amounts: values.components.map((component) => component.tdsAmount),
        tds_ass_vals: values.components.map(
          (component) => component.tdsAssValue,
        ),
        tds_codes: values.components.map(
          (component) => component.tdsName?.value ?? "--",
        ),

        tds_gl_code: values.components.map(
          (component) => component.tds_gl_code ?? "--",
        ),
        vbp_gst_rate: values.components.map((component) => component.gstRate),
        vbt_gstin: values.gst,
        ven_address: values.venAddress,
        ven_amounts: editmodifiedArray,
        ven_code: values.components[0]?.venCode,
        poNumber: values.components.map((component) => component.poNumber),
        projectID: values.components.map((component) => component.projectID),
        vbtKey: editVbtDrawer,
        insertDate: values.components[0]?.insertDate,
        insertBy: values.components[0]?.insertBy,

        roundOffSign: roundOffSign.toString(),
        roundOffValue: roundOffValue.toString(),
        cifValue: values.components.map((component) => component.cifValue),
        cifPrice: values.components.map((component) => component.cifPrice),
        inrPrice: values.components.map((component) => component.inrPrice),
        acknowledgeIRN: values.ackNum,
      };
      updateVbt(finalObj);
    }
  };

  const updateVbt = async (finalData) => {
    setLoading(true);
    try {
      const vbtModule = getApiUrl(editVbtDrawer, editVbtType);
      const link = /^vbt\d+$/.test(vbtModule)
        ? `/tally/${vbtModule}/update`
        : `/tally/vbt/update`;
      const response = await imsAxios.put(link, finalData);

      const success =
        response.success ||
        /updated successfully/i.test(String(response.message ?? ""));
      if (success) {
        showToast(response.message, "success");
        setIsValid(false);
        setEditVbtDrawer(null);
      } else if (response.message) {
        showToast(response.message, "error");
      }
    } catch (error) {
      showToast(error?.message || "Failed to update VBT", "error");
    } finally {
      setLoading(false);
    }
  };
  const addVbt = async (finalData, type) => {
    setLoading(true);
    const response = await imsAxios.post(
      `/tally/${apiUrl}/add_${apiUrl}?type=${type}`,
      finalData,
    );
    const { data } = response;
    if (response.success) {
      showToast(response.message, "success");

      setEditingVBT(null);

      backFunction();
    } else {
      setLoading(false);
      validateResponse(data);
      showToast(response.message, "error");
    }
  };
  const resetForm = () => {
    Vbt01.resetFields();
  };

  const getLastPrice = async (venCode, partArr) => {
    const response = await imsAxios.post("/tally/vbt/lastOptions", {
      partCode: partArr,
      vendorCode: venCode,
    });
    const { data } = response;
    if (typeof data === "object" && data?.length) {
      setLastRateArr(data);
    } else {
      setLastRateArr([]);
    }
  };

  useEffect(() => {
    if (editingVBT?.length > 0) {
      getVBTDetail(editingVBT);
      setIsCreate(true);
      const txn = editingVBT[0]?.transaction ?? editingVBT[0]?.min_transaction;
      let editUrl = txn?.split("/");
      editUrl = editUrl[0];
      getFreightGlOptions(editUrl.toLowerCase());
      getGstGlOptions();
    }
  }, [editingVBT]);

  useEffect(() => {
    if (editVbtDrawer) {
      getEditVbtDetails(editVbtDrawer);
      getFreightGlOptions(getApiUrl(editVbtDrawer, editVbtType));
      getGstGlOptions();
      Vbt01.setFields([
        {
          name: "components",
          touched: false,
        },
      ]);
    }
  }, [editVbtDrawer]);

  useEffect(() => {
    const totals = components?.reduce(
      (acc, item) => {
        acc.billValue += +Number(item.totalBilAmm).toFixed(2);
        acc.taxableValue += +Number(item.taxableValue).toFixed(2);
        acc.freight += +Number(item.freightAmount).toFixed(2);
        acc.cgst += +Number(item.cgstAmount).toFixed(2);
        acc.sgst += +Number(item.sgstAmount).toFixed(2);
        acc.igst += +Number(item.igstAmount).toFixed(2);
        acc.vendorAmount += +Number(item.venAmmount).toFixed(2);
        acc.tds += +Number(item.tdsAmount ?? 0).toFixed(0);
        return acc;
      },
      {
        billValue: 0,
        taxableValue: 0,
        freight: 0,
        cgst: 0,
        sgst: 0,
        igst: 0,
        vendorAmount: 0,
        tds: 0,
      },
    );

    setBillam(totals?.billValue);
    const value = +Number(totals?.taxableValue).toFixed(2);
    const freight = totals?.freight;
    const cgst = +Number(totals?.cgst).toFixed(2);
    const sgst = +Number(totals?.sgst).toFixed(2);
    const igst = +Number(totals?.igst).toFixed(2);
    const tds = totals?.tds;
    let vendorAmount = +Number(totals?.vendorAmount).toFixed(2);

    if (roundOffSign === "+") {
      let newven = vendorAmount + +Number(roundOffValue.toString()).toFixed(2);
      vendorAmount = newven.toFixed(2);
    }
    if (roundOffSign.toString() === "-") {
      let newven = (vendorAmount -= +Number(roundOffValue.toString()).toFixed(
        2,
      ));
      vendorAmount = newven.toFixed(2);
    }

    const arr = [
      {
        title: "Value",
        description: value,
      },
      {
        title: "Freight",
        description: freight,
      },
      {
        title: "CGST",
        description: cgst,
      },
      {
        title: "SGST",
        description: sgst,
      },
      {
        title: "IGST",
        description: igst,
      },
      { title: "TDS", description: tds },
      {
        title: "Round Off",
        description:
          roundOffSign.toString() + [Number(roundOffValue).toFixed(2)],
      },
      {
        title: "Vendor Amount",
        description: vendorAmount,
      },
    ];
    setTaxDetails(arr);
  }, [components, roundOffSign, roundOffValue]);
  return (
    <Drawer
      bodyStyle={{ padding: 5 }}
      loading={loading}
      width="100vw"
      onClose={backFunction}
      open={editingVBT || editVbtDrawer}
      title={
        isCreate
          ? vbtComponent &&
            `${vbtComponent[0]?.venName} | ${vbtComponent[0]?.venCode}`
          : `${editVbtDrawer}`
      }
    >
      {loading && <Loading />}
      <Form
        style={{ height: "100%" }}
        form={Vbt01}
        layout="vertical"
        initialValues={initialValues}
      >
        <Row gutter={5} style={{ height: "100%" }}>
          <Col span={6} style={{ overflow: "hidden", height: "90%" }}>
            <VBTHeaders
              taxDetails={taxDetails}
              form={Vbt01}
              vbtComponent={vbtComponent}
              setVbtComponent={setVbtComponent}
              editingVBT={editingVBT}
              setEditingVBT={setEditingVBT}
              editVBTCode={editVBTCode}
              setEditVBTCode={setEditVBTCode}
              roundOffSign={roundOffSign}
              roundOffValue={roundOffValue}
              setRoundOffSign={setRoundOffSign}
              setRoundOffValue={setRoundOffValue}
              apiUrl={apiUrl}
              components={components}
              billam={billam}
              isValid={isValid}
            />
          </Col>

          <Col
            span={18}
            style={{
              height: "90%",
              overflowX: "hidden",
              overflowY: "auto",
            }}
          >
            <Form.List name="components">
              {(fields, { add, remove }) => (
                <>
                  <Col>
                    {fields.map((field, index) => (
                      <Form.Item noStyle key={field.key || index}>
                        <SingleComponent
                          fields={fields}
                          field={field}
                          index={index}
                          add={add}
                          form={Vbt01}
                          remove={remove}
                          tdsArray={tdsArray}
                          allTdsOptions={allTdsOptions}
                          getGl={getGl}
                          glCodes={glCodes}
                          setGlCodes={setGlCodes}
                          apiUrl={apiUrl}
                          isCreate={isCreate}
                          setIsCreate={setIsCreate}
                          loading={loading}
                          setEditApiUrl={setEditApiUrl}
                          editApiUrl={editApiUrl}
                          freightGlOptions={freightGlOptions}
                          setFreightGlOptions={freightGlOptions}
                          setglState={setglState}
                          glstate={glstate}
                          getGstGlOptions={getGstGlOptions}
                          lastRateArr={lastRateArr}
                          isValid={isValid}
                        />
                      </Form.Item>
                    ))}
                  </Col>
                </>
              )}
            </Form.List>
          </Col>
        </Row>
      </Form>
      <NavFooter
        nextLabel="Submit"
        submitFunction={() => {
          showCofirmModal();
        }}
        resetFunction={backFunction}
        loading={loading}
      />
    </Drawer>
  );
}

export default VBT01Report;
const initialValues = {
  minId: "",
};


const getApiUrl = (vbtCode, vbtType) => {
  const prefix = vbtCode.split("/")[0].toLowerCase();
  if (/^vbt\d+$/.test(prefix)) return prefix;
  const type = String(vbtType ?? "").trim().toLowerCase();
  return /^vbt\d+$/.test(type) ? type : prefix;
};
