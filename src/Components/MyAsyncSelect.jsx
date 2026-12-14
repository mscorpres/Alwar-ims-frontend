import { useEffect, useState, forwardRef } from "react";
import { Select, Spin, Row } from "antd";
const MyAsyncSelect = forwardRef(function MyAsyncSelect(
  {
    value,
    onChange,
    showError = false,
    loadOptions,
    size,
    placeholder,
    onBlur,
    optionsState,
    defaultValue,
    selectLoading,
    labelInValue,
    mode,
    disabled,
    noBorder,
    color,
    hideArrow,
    onFocus,
    onMouseEnter,
    message = "Field is required",
  },
  ref,
) {
  const [searchValue, setSearchValue] = useState("");
  const updatedValue = useDebounce(searchValue);

  useEffect(() => {
    if (updatedValue.length >= 3) {
      loadOptions(updatedValue);
    }
  }, [updatedValue]);

  // Normalize value for labelInValue mode
  const normalizedValue = labelInValue
    ? Array.isArray(value)
      ? value
      : value && typeof value === "object" && value.value !== undefined
      ? value
      : value === "" || value === null || value === undefined
        ? undefined
        : undefined
    : value;

  const isEmpty = Array.isArray(normalizedValue)
    ? normalizedValue.length === 0
    : !normalizedValue ||
      normalizedValue === undefined ||
      normalizedValue === null ||
      normalizedValue === "" ||
      !normalizedValue?.value;
  const showValidation = showError && isEmpty;

  return (
    <div style={{ position: "relative", width: "100%" }}>
      <Select
        ref={ref}
        onMouseEnter={onMouseEnter}
        onBlur={onBlur}
        disabled={disabled}
        showSearch
        variant={noBorder ? "borderless" : "outlined"}
        value={normalizedValue}
        placeholder={placeholder}
        onFocus={onFocus}
        // suffixIcon={<SearchOutlined />}
        // allowClear
        defaultValue={defaultValue}
        mode={mode}
        suffixIcon={hideArrow ? null : undefined}
        size={size ? size : "default"}
        style={{
          width: "100%",
          color: color,
          cursor: "pointer",
        }}
        filterOption={false}
        onSearch={(value) => {
          setSearchValue(value);
        }}
        onChange={onChange}
        notFoundContent={
          selectLoading ? (
            <Row justify="center" style={{ padding: 5 }}>
              <Spin size="small" />
            </Row>
          ) : null
        }
        labelInValue={labelInValue}
        options={(optionsState || []).map((d) => ({
          value: d.value,
          label: d.text,
        }))}
      />
      {showValidation && (
        <span className="field-validation-tooltip">{message}</span>
      )}
    </div>
  );
});

export default MyAsyncSelect;

export const useDebounce = (value, delay = 500) => {
  const [debouncedValue, setDebouncedValue] = useState(value);

  useEffect(() => {
    const timeout = setTimeout(() => {
      setDebouncedValue(value);
    }, delay);

    return () => clearTimeout(timeout);
  }, [value, delay]);

  return debouncedValue;
};
