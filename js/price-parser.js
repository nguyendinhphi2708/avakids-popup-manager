        const PriceParser = {
            parse(raw, isManual = false) {
                if (raw === null || raw === undefined) return { valid: false, error: "Dữ liệu trống", rawText: "" };
                let str = String(raw).trim();
                if (!str) return { valid: false, error: "Dữ liệu trống", rawText: "" };

                // YÊU CẦU 3: Nếu là nhập thủ công, giữ nguyên các chữ nếu không phải là định dạng số thuần túy
                if (isManual) {
                    const noSpace = str.replace(/\s/g, '');
                    // Nếu chứa chữ cái (không phải số, chấm, phẩy, hoặc ký hiệu Đ) thì trả về nguyên bản
                    if (/[a-zA-Z]/i.test(noSpace) && !/^[0-9.,]+[đĐ]?$/i.test(noSpace)) {
                        return { valid: true, value: str, formatted: str }; 
                    }
                }

                str = str.replace(/(?:vnđ|vnd|đ|\s)/gi, '');

                let isFloatDetected = false;
                if (typeof raw === 'number' && !isNaN(raw) && String(raw).includes('.')) {
                    isFloatDetected = true;
                } else if (str.includes('.') && !str.includes(',')) {
                    const parts = str.split('.');
                    if (parts[parts.length - 1].length !== 3) {
                        isFloatDetected = true;
                    }
                }

                if (isFloatDetected) {
                    const numFloat = parseFloat(str);
                    if (!isNaN(numFloat)) {
                        let roundedNum = Math.floor(numFloat);
                        if (roundedNum >= 1000) {
                            roundedNum = Math.floor(roundedNum / 1000) * 1000;
                        }
                        return { valid: true, value: roundedNum, formatted: roundedNum.toLocaleString('vi-VN') + " Đ" };
                    }
                }

                const hasDot = str.includes('.');
                const hasComma = str.includes(',');

                if (hasDot && hasComma) {
                    const lastDot = str.lastIndexOf('.');
                    const lastComma = str.lastIndexOf(',');
                    if (lastComma > lastDot) str = str.substring(0, lastComma).replace(/\./g, '');
                    else str = str.substring(0, lastDot).replace(/,/g, '');
                } else if (hasDot) {
                    const parts = str.split('.');
                    if (parts.length > 1 && parts.every((p, idx) => idx === 0 || p.length === 3)) {
                        str = str.replace(/\./g, '');
                    } else if (parts.length === 2 && parts[1].length !== 3) {
                        if(isManual) return { valid: true, value: raw, formatted: raw };
                        return { valid: false, error: "Dấu chấm không chuẩn", rawText: raw };
                    } else {
                        str = str.replace(/\./g, '');
                    }
                } else if (hasComma) {
                    const parts = str.split(',');
                    if (parts.length > 1 && parts.every((p, idx) => idx === 0 || p.length === 3)) {
                        str = str.replace(/,/g, '');
                    } else {
                        if(isManual) return { valid: true, value: raw, formatted: raw };
                        return { valid: false, error: "Dấu phẩy không chuẩn", rawText: raw };
                    }
                }

                let num = Number(str);
                if (isNaN(num) || num < 0) {
                    if(isManual) return { valid: true, value: raw, formatted: raw };
                    return { valid: false, error: "Số không hợp lệ", rawText: raw };
                }
                
                if (num >= 1000) {
                    num = Math.floor(num / 1000) * 1000;
                }
                return { valid: true, value: num, formatted: num.toLocaleString('vi-VN') + " Đ" };
            }
        };


if (typeof module !== 'undefined' && module.exports) {
    module.exports = { PriceParser };
}
