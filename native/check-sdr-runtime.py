import importlib.util, json, shutil, sys
report = {"python": sys.version, "soapysdr_python": importlib.util.find_spec("SoapySDR") is not None,
          "numpy": importlib.util.find_spec("numpy") is not None,
          "soapysdrutil": shutil.which("SoapySDRUtil"), "rtl_test": shutil.which("rtl_test")}
if report["soapysdr_python"]:
    try:
        import SoapySDR
        report["soapy_version"] = SoapySDR.getLibVersion()
        report["devices"] = [dict(x) for x in SoapySDR.Device.enumerate()]
    except Exception as exc:
        report["enumeration_error"] = str(exc)
print(json.dumps(report, indent=2, default=str))
