def format_bytes(bytes_value: float, precision: int = 2) -> dict:
    """
    Convert bytes to appropriate unit (GB, MB, KB, B)
    Returns dict with value and unit
    """
    if bytes_value >= 1024**3:  # GB
        return {
            "value": round(bytes_value / (1024**3), precision),
            "unit": "GB"
        }
    elif bytes_value >= 1024**2:  # MB
        return {
            "value": round(bytes_value / (1024**2), precision),
            "unit": "MB"
        }
    elif bytes_value >= 1024:  # KB
        return {
            "value": round(bytes_value / 1024, precision),
            "unit": "KB"
        }
    else:  # Bytes
        return {
            "value": round(bytes_value, precision),
            "unit": "B"
        }

def format_bytes_string(bytes_value: float, precision: int = 2) -> str:
    """Convert bytes to human-readable string"""
    formatted = format_bytes(bytes_value, precision)
    return f"{formatted['value']} {formatted['unit']}"

def mb_to_appropriate_unit(mb_value: float, precision: int = 2) -> dict:
    """Convert MB to appropriate unit"""
    bytes_value = mb_value * (1024**2)
    return format_bytes(bytes_value, precision)

def gb_to_appropriate_unit(gb_value: float, precision: int = 2) -> dict:
    """Convert GB to appropriate unit if needed"""
    if gb_value >= 1024:  # TB
        return {
            "value": round(gb_value / 1024, precision),
            "unit": "TB"
        }
    return {
        "value": round(gb_value, precision),
        "unit": "GB"
    }
