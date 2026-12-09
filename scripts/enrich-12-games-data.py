# -*- coding: utf-8 -*-
"""
Enriches all 12 mini-games in scripts/data/games.json with:
  - Bilingual glossary keywords (English -> Vietnamese) per game
  - Vietnamese translation (prompt_vi) for all 96 questions
  - Detailed Vietnamese math explanation + formula (explanation_vi) for all 96 questions
  - Category / challenge tags matching exact specs in 'Câu lệnh thiết kế 12 trò chơi.docx'
NEVER modifies original question prompts, options, or correct answers!
Then syncs game_config directly to live Supabase `lesson_games` table.
"""
import json
import os
import urllib.request

GAMES_JSON = r"d:\Study-math\scripts\data\games.json"

KEYWORDS_BY_LESSON = {
    1: [
        {"en": "Linear equation", "vi": "Phương trình bậc nhất"},
        {"en": "Variable", "vi": "Ẩn số / Biến"},
        {"en": "Ordered pair", "vi": "Cặp số có thứ tự"},
        {"en": "System of equations", "vi": "Hệ phương trình"},
        {"en": "Solution", "vi": "Nghiệm"},
    ],
    2: [
        {"en": "Substitution", "vi": "Phương pháp thế"},
        {"en": "Elimination", "vi": "Phương pháp cộng đại số"},
        {"en": "Express y", "vi": "Biểu diễn y theo x"},
        {"en": "Add / Subtract", "vi": "Cộng / Trừ hai phương trình"},
        {"en": "Both equations", "vi": "Cả hai phương trình"},
    ],
    3: [
        {"en": "Total", "vi": "Tổng số / Tổng tiền"},
        {"en": "Sum", "vi": "Tổng"},
        {"en": "Difference", "vi": "Hiệu"},
        {"en": "More than", "vi": "Lớn hơn / Nhiều hơn"},
        {"en": "Unknowns", "vi": "Ẩn số"},
    ],
    4: [
        {"en": "Solve", "vi": "Giải phương trình"},
        {"en": "Expand", "vi": "Nhân phân phối / Bỏ ngoặc"},
        {"en": "Find the mistake", "vi": "Tìm lỗi sai"},
        {"en": "Simplify", "vi": "Rút gọn"},
        {"en": "Check the solution", "vi": "Thử lại nghiệm"},
    ],
    5: [
        {"en": "Greater than (>)", "vi": "Lớn hơn"},
        {"en": "Less than (<)", "vi": "Nhỏ hơn"},
        {"en": "True", "vi": "Đúng"},
        {"en": "False", "vi": "Sai"},
        {"en": "Inequality", "vi": "Bất đẳng thức"},
    ],
    6: [
        {"en": "Number line", "vi": "Trục số"},
        {"en": "Greater than (>)", "vi": "Lớn hơn"},
        {"en": "Closed circle (●)", "vi": "Chấm đặc (lấy dấu =)"},
        {"en": "Open circle (○)", "vi": "Chấm rỗng (không lấy dấu =)"},
        {"en": "Reverse the sign", "vi": "Đổi chiều bất đẳng thức"},
    ],
    7: [
        {"en": "Square root (√)", "vi": "Căn bậc hai số học"},
        {"en": "Defined", "vi": "Có nghĩa / Xác định"},
        {"en": "Non-negative", "vi": "Không âm (≥ 0)"},
        {"en": "Expression", "vi": "Biểu thức"},
    ],
    8: [
        {"en": "Radical", "vi": "Căn thức"},
        {"en": "Product (a × b)", "vi": "Tích"},
        {"en": "Quotient (a / b)", "vi": "Thương"},
        {"en": "Property", "vi": "Tính chất"},
    ],
    9: [
        {"en": "Simplify", "vi": "Rút gọn"},
        {"en": "Simplified", "vi": "Đã rút gọn"},
        {"en": "Not simplified", "vi": "Chưa rút gọn"},
        {"en": "Like radicals", "vi": "Căn thức đồng dạng"},
        {"en": "Find the mistake", "vi": "Tìm lỗi sai"},
    ],
    10: [
        {"en": "Cube root (∛)", "vi": "Căn bậc ba"},
        {"en": "Cube", "vi": "Lập phương (a³)"},
        {"en": "Negative number", "vi": "Số âm"},
        {"en": "Real numbers", "vi": "Tập số thực"},
    ],
    11: [
        {"en": "Right triangle", "vi": "Tam giác vuông"},
        {"en": "Hypotenuse", "vi": "Cạnh huyền"},
        {"en": "Opposite", "vi": "Cạnh đối"},
        {"en": "Adjacent", "vi": "Cạnh kề"},
        {"en": "Acute angle (α)", "vi": "Góc nhọn α"},
    ],
    12: [
        {"en": "Hypotenuse", "vi": "Cạnh huyền"},
        {"en": "Opposite / Adjacent", "vi": "Cạnh đối / Cạnh kề"},
        {"en": "Angle of elevation", "vi": "Góc nâng"},
        {"en": "Shadow", "vi": "Bóng (cây)"},
        {"en": "Height", "vi": "Chiều cao"},
    ],
}

# (lesson_number, question_number) -> (prompt_vi, explanation_vi, tag_vi)
ENRICHMENTS = {
    # ---------------- GAME 1: EQUATION DETECTIVE ----------------
    (1, 1): (
        "Đâu là phương trình bậc nhất hai ẩn?",
        "Phương trình bậc nhất hai ẩn có dạng $ax + by = c$ ($a, b$ không đồng thời bằng $0$). $2x + 3y = 6$ đúng dạng; $x^2 + y = 5$ là bậc 2, $xy = 4$ có tích hai ẩn, $x + 2 = 0$ chỉ có 1 ẩn.",
        "Nhận diện",
    ),
    (1, 2): (
        "Trong phương trình $2x + 3y = 6$, có bao nhiêu ẩn số?",
        "Phương trình $2x + 3y = 6$ có đúng **2 ẩn số** là $x$ và $y$.",
        "Nhận diện",
    ),
    (1, 3): (
        "Chọn cặp số có thứ tự đúng thỏa mãn $x + y = 5$.",
        "Thay từng cặp vào $x + y$: chỉ có $(2; 3)$ cho $2 + 3 = 5$ đúng. Các cặp khác cho $3, 6, 6 \\ne 5$.",
        "Tìm nghiệm",
    ),
    (1, 4): (
        "Đâu là hệ hai phương trình bậc nhất hai ẩn?",
        "Cả hai phương trình $x + y = 5$ và $2x - y = 1$ đều là phương trình bậc nhất hai ẩn $x, y$.",
        "Nhận diện",
    ),
    (1, 5): (
        "Ghép các từ tiếng Anh Toán học với nghĩa tiếng Việt tương ứng:",
        "Equation = Phương trình; Variable = Biến (ẩn); Solution = Nghiệm; System = Hệ phương trình.",
        "Ghép cặp",
    ),
    (1, 6): (
        "Cặp số $(1; 2)$ có thỏa mãn $2x + y = 4$ không?",
        "Thay $x = 1, y = 2$ vào vế trái: $2(1) + 2 = 4$ bằng vế phải. Vậy $(1; 2)$ thỏa mãn (Yes).",
        "Kiểm tra nghiệm",
    ),
    (1, 7): (
        "Cặp số nào thỏa mãn cả hai phương trình $x + y = 5$ và $x - y = 1$?",
        "Thay $(3; 2)$: $3 + 2 = 5$ (đúng) và $3 - 2 = 1$ (đúng). Vậy $(3; 2)$ là nghiệm chung của hệ.",
        "Tìm nghiệm",
    ),
    (1, 8): (
        "Nghiệm của một hệ phương trình là gì?",
        "Nghiệm của hệ hai phương trình bậc nhất hai ẩn là một cặp số $(x; y)$ thỏa mãn đồng thời **cả hai phương trình** của hệ.",
        "Chọn đáp án",
    ),

    # ---------------- GAME 2: MISSION: SOLVE THE SYSTEM ----------------
    (2, 1): (
        "Phương pháp nào dùng kỹ thuật thế (substitution)?",
        "Substitution nghĩa là **phương pháp thế**: rút một ẩn từ phương trình này rồi thế vào phương trình còn lại.",
        "Cửa 1 · Câu 1/2",
    ),
    (2, 2): (
        "Giải hệ phương trình: $x + y = 5$; $x - y = 1$.",
        "Cộng hai phương trình: $(x+y)+(x-y) = 5+1 \\Rightarrow 2x = 6 \\Rightarrow x = 3$. Thay vào được $y = 5 - 3 = 2$. Nghiệm là $(3; 2)$.",
        "Cửa 1 · Câu 2/2",
    ),
    (2, 3): (
        "Từ $x + y = 7$, hãy biểu diễn $y$ theo $x$:",
        "Chuyển $x$ từ vế trái sang vế phải và đổi dấu: $y = 7 - x$.",
        "Cửa 2 · Câu 1/2",
    ),
    (2, 4): (
        "Giải hệ phương trình: $x + y = 6$; $x = 2$.",
        "Thế $x = 2$ vào $x + y = 6$: $2 + y = 6 \\Rightarrow y = 4$. Vậy nghiệm là $(2; 4)$.",
        "Cửa 2 · Câu 2/2",
    ),
    (2, 5): (
        "Giải hệ phương trình: $2x + y = 7$; $x - y = 2$.",
        "Cộng vế theo vế để khử $y$: $3x = 9 \\Rightarrow x = 3$. Thay vào $x - y = 2 \\Rightarrow 3 - y = 2 \\Rightarrow y = 1$. Nghiệm là $(3; 1)$.",
        "Cửa 3 · Câu 1/2",
    ),
    (2, 6): (
        "Phép toán nào giúp khử ẩn $y$ trong hệ $2x + y = 7$ và $x - y = 2$?",
        "Hệ số của $y$ ở hai phương trình là $+1$ và $-1$ (đối nhau), nên **cộng hai phương trình** (Add the two equations) sẽ triệt tiêu $y$.",
        "Cửa 3 · Câu 2/2",
    ),
    (2, 7): (
        "Giải hệ phương trình: $x + y = 8$; $x - y = 2$.",
        "Cộng hai phương trình: $2x = 10 \\Rightarrow x = 5$. Suy ra $y = 8 - 5 = 3$. Nghiệm là $(5; 3)$.",
        "Cửa 4 · Câu 1/2",
    ),
    (2, 8): (
        "Nghiệm của một hệ phương trình phải thỏa mãn điều kiện nào?",
        "Nghiệm của hệ phải làm đúng đồng thời **cả hai phương trình** (Both equations).",
        "Cửa 4 · Câu 2/2",
    ),

    # ---------------- GAME 3: MATH IN REAL LIFE ----------------
    (3, 1): (
        "Từ \"total\" có nghĩa là gì?",
        "Total nghĩa là **tổng số / tổng cộng** (thường dùng khi tính tổng tiền, tổng số lượng trong bài toán thực tế).",
        "Từ vựng thực tế",
    ),
    (3, 2): (
        "Hai số có tổng bằng 10. Hãy chọn phương trình đúng.",
        "Tổng (sum) của hai số $x$ và $y$ bằng $10$ được biểu diễn bằng phương trình $x + y = 10$.",
        "Lập phương trình",
    ),
    (3, 3): (
        "Hai cây bút có giá 10.000 VND mỗi cây. Tổng số tiền là bao nhiêu?",
        "Tổng tiền $= 2 \\times 10.000 = 20.000\\text{ VND}$.",
        "Tính tiền siêu thị",
    ),
    (3, 4): (
        "Một số lớn hơn số kia 3 đơn vị. Hãy chọn phương trình đúng.",
        "\"3 more than\" nghĩa là lớn hơn $3$ đơn vị: $x = y + 3$.",
        "Lập phương trình",
    ),
    (3, 5): (
        "Tổng của hai số là 12 và hiệu của chúng là 4. Hệ phương trình nào đúng?",
        "Tổng là 12 $\\Rightarrow x + y = 12$; hiệu là 4 $\\Rightarrow x - y = 4$. Vậy hệ đúng là $x + y = 12;\\ x - y = 4$.",
        "Lập hệ phương trình",
    ),
    (3, 6): (
        "Giải hệ phương trình: $x + y = 12$; $x - y = 4$.",
        "Cộng hai phương trình: $2x = 16 \\Rightarrow x = 8$. Suy ra $y = 12 - 8 = 4$. Nghiệm là $(8; 4)$.",
        "Giải hệ thực tế",
    ),
    (3, 7): (
        "Một cửa hàng bán 2 quyển vở và 1 cây bút với giá 25.000 VND. Nếu 1 quyển vở giá 10.000 VND thì 1 cây bút giá bao nhiêu?",
        "Giá 2 quyển vở là $2 \\times 10.000 = 20.000\\text{ VND}$. Giá 1 cây bút $= 25.000 - 20.000 = 5.000\\text{ VND}$.",
        "Hóa đơn văn phòng phẩm",
    ),
    (3, 8): (
        "Bước quan trọng đầu tiên khi giải bài toán có lời văn bằng cách lập hệ phương trình là gì?",
        "Bước 1 luôn là **chọn ẩn số** (Choose unknowns) và đặt điều kiện thích hợp cho ẩn trước khi lập phương trình.",
        "Quy trình giải bài toán",
    ),

    # ---------------- GAME 4: EQUATION PUZZLE CHALLENGE ----------------
    (4, 1): (
        "Giải phương trình: $2x + 4 = 10$.",
        "Chuyển vế: $2x = 10 - 4 = 6 \\Rightarrow x = 6 : 2 = 3$.",
        "Giải phương trình",
    ),
    (4, 2): (
        "Sắp xếp các bước giải và chọn bước đầu tiên đúng cho $3(x + 2) = 12$:",
        "Nhân phân phối $3$ vào cả $x$ và $2$: $3 \\cdot x + 3 \\cdot 2 = 12 \\Rightarrow 3x + 6 = 12$. Sau đó $3x = 6 \\Rightarrow x = 2$.",
        "Sắp xếp bước giải",
    ),
    (4, 3): (
        "Giải phương trình: $2(x - 1) = 6$.",
        "Chia hai vế cho $2$: $x - 1 = 3 \\Rightarrow x = 3 + 1 = 4$. (Hoặc khai triển $2x - 2 = 6 \\Rightarrow 2x = 8 \\Rightarrow x = 4$).",
        "Giải phương trình",
    ),
    (4, 4): (
        "Tìm lỗi sai trong phép biến đổi: $2(x + 3) = 2x + 3$.",
        "Lỗi sai ở số hạng $+3$: khi nhân phân phối $2$ vào $(x + 3)$, phải nhân $2$ với cả $3$. Khai triển đúng là $2x + 6$.",
        "Tìm lỗi sai",
    ),
    (4, 5): (
        "Giải phương trình: $\\dfrac{x}{2} + 3 = 5$.",
        "Chuyển $3$ sang vế phải: $\\dfrac{x}{2} = 5 - 3 = 2$. Nhân hai vế với $2$: $x = 4$.",
        "Giải phương trình",
    ),
    (4, 6): (
        "Từ \"simplify\" có nghĩa là gì?",
        "Simplify nghĩa là **rút gọn** (thu gọn các hạng tử đồng dạng hoặc đưa biểu thức về dạng đơn giản nhất).",
        "Từ vựng Toán học",
    ),
    (4, 7): (
        "Giải phương trình: $\\dfrac{x - 1}{3} = 2$.",
        "Nhân hai vế với $3$: $x - 1 = 6 \\Rightarrow x = 6 + 1 = 7$.",
        "Giải phương trình",
    ),
    (4, 8): (
        "Chúng ta nên làm gì sau khi tìm được nghiệm?",
        "Sau khi giải xong cần **thử lại nghiệm** (Check the solution) vào phương trình ban đầu (và kiểm tra điều kiện xác định nếu có).",
        "Kiểm tra nghiệm",
    ),

    # ---------------- GAME 5: TRUE OR FALSE? ----------------
    (5, 1): (
        "Nhận định: $5 > 3$ (5 lớn hơn 3).",
        "ĐÚNG (TRUE): Trên trục số, $5$ nằm bên phải $3$ nên $5 > 3$.",
        "So sánh số",
    ),
    (5, 2): (
        "Nhận định: $2 < 1$ (2 nhỏ hơn 1).",
        "SAI (FALSE): $2$ lớn hơn $1$ ($2 > 1$), không phải nhỏ hơn $1$.",
        "So sánh số",
    ),
    (5, 3): (
        "Nếu $a > b$, thì $a + 2 > b + 2$.",
        "ĐÚNG (TRUE): Khi cộng cùng một số ($+2$) vào hai vế của bất đẳng thức, chiều bất đẳng thức **giữ nguyên**.",
        "Cộng hai vế",
    ),
    (5, 4): (
        "Nếu $a > b$, thì $a - 3 > b - 3$.",
        "ĐÚNG (TRUE): Khi trừ cùng một số ($-3$) ở hai vế của bất đẳng thức, chiều bất đẳng thức **giữ nguyên**.",
        "Trừ hai vế",
    ),
    (5, 5): (
        "Nếu $a > b$, thì $-a > -b$.",
        "SAI (FALSE): Khi nhân hai vế với số âm ($-1$), ta phải **đổi chiều** bất đẳng thức thành $-a < -b$.",
        "Nhân số âm",
    ),
    (5, 6): (
        "Nếu $2 < 5$, thì $2 + 3 < 5 + 3$.",
        "ĐÚNG (TRUE): Ta có $2 + 3 = 5$ và $5 + 3 = 8$, mà $5 < 8$.",
        "Cộng hai vế",
    ),
    (5, 7): (
        "Nếu $3 < 7$, thì $-3 < -7$.",
        "SAI (FALSE): Nhân hai vế với $-1$ phải đổi chiều thành $-3 > -7$ (trên trục số $-3$ nằm bên phải $-7$).",
        "Nhân số âm",
    ),
    (5, 8): (
        "Nếu $a < b$ và $c > 0$, thì $ac < bc$.",
        "ĐÚNG (TRUE): Khi nhân cả hai vế của bất đẳng thức với một số dương ($c > 0$), chiều bất đẳng thức **giữ nguyên**.",
        "Nhân số dương",
    ),

    # ---------------- GAME 6: NUMBER LINE RACE ----------------
    (6, 1): (
        "Giải bất phương trình: $x + 2 > 5$.",
        "Chuyển $+2$ sang vế phải: $x > 5 - 2 \\Rightarrow x > 3$. Biểu diễn bằng chấm rỗng tại $3$ và mũi tên sang phải.",
        "Trục số nghiệm",
    ),
    (6, 2): (
        "Giải bất phương trình: $2x < 8$.",
        "Chia hai vế cho $2 > 0$ (giữ nguyên chiều): $x < 4$. Biểu diễn bằng chấm rỗng tại $4$ và mũi tên sang trái.",
        "Trục số nghiệm",
    ),
    (6, 3): (
        "Giải bất phương trình: $x - 3 \\le 2$.",
        "Chuyển $-3$ sang vế phải: $x \\le 2 + 3 \\Rightarrow x \\le 5$. Có dấu bằng nên dùng **chấm đặc** tại $5$, mũi tên sang trái.",
        "Trục số nghiệm",
    ),
    (6, 4): (
        "Giải bất phương trình: $-2x > 6$.",
        "Chia hai vế cho $-2 < 0$ phải **đổi chiều** dấu $>$ thành $<$: $x < \\dfrac{6}{-2} = -3$.",
        "Đổi chiều dấu",
    ),
    (6, 5): (
        "Ký hiệu nào có nghĩa là \"greater than\" (lớn hơn)?",
        "Ký hiệu **$>$** đọc là \"greater than\" (lớn hơn). ($<$ là nhỏ hơn, $\\le$ là nhỏ hơn hoặc bằng).",
        "Ký hiệu bất đẳng thức",
    ),
    (6, 6): (
        "Số nào thỏa mãn bất phương trình $x < 4$?",
        "Chỉ có $3 < 4$. Số $4$ không thỏa mãn vì dấu $<$ là nghiêm ngặt (chấm rỗng tại $4$).",
        "Kiểm tra nghiệm",
    ),
    (6, 7): (
        "Tập nghiệm $x \\ge 2$ được biểu diễn trên trục số như thế nào?",
        "Vì có dấu bằng ($\\ge$) nên tại $2$ là **vòng tròn đặc (closed circle)**, và lớn hơn nên mũi tên hướng **sang phải**.",
        "Biểu diễn trục số",
    ),
    (6, 8): (
        "Giải bất phương trình: $3x + 1 \\le 10$.",
        "Chuyển vế: $3x \\le 9$. Chia hai vế cho $3 > 0$: $x \\le 3$ (chấm đặc tại $3$, mũi tên sang trái).",
        "Trục số nghiệm",
    ),

    # ---------------- GAME 7: SQUARE ROOT MEMORY ----------------
    (7, 1): (
        "Căn bậc hai số học của 25 là bao nhiêu?",
        "Vì $5 \\ge 0$ và $5^2 = 25$ nên $\\sqrt{25} = 5$.",
        "Tính căn bậc hai",
    ),
    (7, 2): (
        "Tính giá trị của $\\sqrt{49}$.",
        "Vì $7 \\ge 0$ và $7^2 = 49$ nên $\\sqrt{49} = 7$.",
        "Tính căn bậc hai",
    ),
    (7, 3): (
        "Số nào có căn bậc hai số học bằng 8?",
        "Bình phương hai vế: $8^2 = 64$, nên $\\sqrt{64} = 8$.",
        "Tìm số từ căn",
    ),
    (7, 4): (
        "Tính giá trị của $\\sqrt{0}$.",
        "Vì $0^2 = 0$ nên $\\sqrt{0} = 0$.",
        "Tính căn bậc hai",
    ),
    (7, 5): (
        "Căn bậc hai số học của 81 là:",
        "Vì $9 \\ge 0$ và $9^2 = 81$ nên $\\sqrt{81} = 9$.",
        "Tính căn bậc hai",
    ),
    (7, 6): (
        "Tìm điều kiện để $\\sqrt{x - 2}$ xác định (có nghĩa).",
        "Căn thức $\\sqrt{A}$ xác định khi $A \\ge 0$. Do đó $x - 2 \\ge 0 \\Leftrightarrow x \\ge 2$.",
        "Điều kiện xác định",
    ),
    (7, 7): (
        "Tính giá trị của $\\sqrt{\\dfrac{16}{25}}$.",
        "Áp dụng quy tắc khai phương một thương: $\\sqrt{\\dfrac{16}{25}} = \\dfrac{\\sqrt{16}}{\\sqrt{25}} = \\dfrac{4}{5}$.",
        "Căn của phân số",
    ),
    (7, 8): (
        "Biểu thức nào luôn không âm (non-negative)?",
        "Theo định nghĩa căn bậc hai số học, $\\sqrt{x} \\ge 0$ với mọi $x \\ge 0$. Các biểu thức $-\\sqrt{x}, -x^2, -5$ đều $\\le 0$.",
        "Tính chất không âm",
    ),

    # ---------------- GAME 8: RADICAL TREASURE HUNT ----------------
    (8, 1): (
        "Tính $\\sqrt{4 \\times 9}$.",
        "$\\sqrt{4 \\times 9} = \\sqrt{4} \\times \\sqrt{9} = 2 \\times 3 = 6$ (hoặc $\\sqrt{36} = 6$).",
        "Trạm 1 · Khai căn tích",
    ),
    (8, 2): (
        "Tính $\\sqrt{25 \\times 4}$.",
        "$\\sqrt{25 \\times 4} = \\sqrt{25} \\times \\sqrt{4} = 5 \\times 2 = 10$ (hoặc $\\sqrt{100} = 10$).",
        "Trạm 2 · Khai căn tích",
    ),
    (8, 3): (
        "Tính $\\sqrt{\\dfrac{36}{4}}$.",
        "$\\sqrt{\\dfrac{36}{4}} = \\dfrac{\\sqrt{36}}{\\sqrt{4}} = \\dfrac{6}{2} = 3$ (hoặc $\\sqrt{9} = 3$).",
        "Trạm 3 · Khai căn thương",
    ),
    (8, 4): (
        "Tính $\\sqrt{16 \\times 25}$.",
        "$\\sqrt{16 \\times 25} = \\sqrt{16} \\times \\sqrt{25} = 4 \\times 5 = 20$.",
        "Trạm 4 · Khai căn tích",
    ),
    (8, 5): (
        "Tính $\\sqrt{\\dfrac{100}{25}}$.",
        "$\\sqrt{\\dfrac{100}{25}} = \\sqrt{4} = 2$ (hoặc $\\dfrac{10}{5} = 2$).",
        "Trạm 5 · Khai căn thương",
    ),
    (8, 6): (
        "Tính $\\sqrt{9 \\times 16}$.",
        "$\\sqrt{9 \\times 16} = \\sqrt{9} \\times \\sqrt{16} = 3 \\times 4 = 12$.",
        "Trạm 6 · Khai căn tích",
    ),
    (8, 7): (
        "Tính $\\sqrt{\\dfrac{49}{64}}$.",
        "$\\sqrt{\\dfrac{49}{64}} = \\dfrac{\\sqrt{49}}{\\sqrt{64}} = \\dfrac{7}{8}$.",
        "Trạm 7 · Khai căn thương",
    ),
    (8, 8): (
        "Tính chất nào đúng với $a \\ge 0$ và $b \\ge 0$?",
        "Với hai số không âm $a, b \\ge 0$, căn bậc hai của một tích bằng tích các căn bậc hai: $\\sqrt{ab} = \\sqrt{a} \\times \\sqrt{b}$.",
        "Trạm 8 · Kho báu",
    ),

    # ---------------- GAME 9: SIMPLIFY IT! ----------------
    (9, 1): (
        "Rút gọn $\\sqrt{50}$.",
        "Đưa thừa số $5^2 = 25$ ra ngoài dấu căn: $\\sqrt{50} = \\sqrt{25 \\times 2} = 5\\sqrt{2}$.",
        "Đưa thừa số ra ngoài căn",
    ),
    (9, 2): (
        "Rút gọn $\\sqrt{12}$.",
        "Đưa thừa số $2^2 = 4$ ra ngoài dấu căn: $\\sqrt{12} = \\sqrt{4 \\times 3} = 2\\sqrt{3}$.",
        "Đưa thừa số ra ngoài căn",
    ),
    (9, 3): (
        "Rút gọn $3\\sqrt{2} + 2\\sqrt{2}$.",
        "Thu gọn căn thức đồng dạng (cùng phần $\\sqrt{2}$): $(3 + 2)\\sqrt{2} = 5\\sqrt{2}$.",
        "Căn thức đồng dạng",
    ),
    (9, 4): (
        "Rút gọn $5\\sqrt{3} - 2\\sqrt{3}$.",
        "Thu gọn căn thức đồng dạng (cùng phần $\\sqrt{3}$): $(5 - 2)\\sqrt{3} = 3\\sqrt{3}$.",
        "Căn thức đồng dạng",
    ),
    (9, 5): (
        "Rút gọn $\\sqrt{75}$.",
        "Tách $75 = 25 \\times 3 = 5^2 \\times 3$, đưa $5$ ra ngoài dấu căn: $\\sqrt{75} = 5\\sqrt{3}$.",
        "Đưa thừa số ra ngoài căn",
    ),
    (9, 6): (
        "Tìm lỗi sai trong phép biến đổi: $\\sqrt{9 + 16} = \\sqrt{9} + \\sqrt{16}$.",
        "Sai! Không được tách căn của một tổng thành tổng hai căn: vế trái $\\sqrt{9 + 16} = \\sqrt{25} = 5$, còn vế phải $\\sqrt{9} + \\sqrt{16} = 3 + 4 = 7 \\ne 5$.",
        "Tìm lỗi sai",
    ),
    (9, 7): (
        "Rút gọn $2\\sqrt{5} + \\sqrt{5} - 3\\sqrt{5}$.",
        "Cộng trừ hệ số các căn thức đồng dạng $\\sqrt{5}$: $(2 + 1 - 3)\\sqrt{5} = 0\\sqrt{5} = 0$.",
        "Căn thức đồng dạng",
    ),
    (9, 8): (
        "Rút gọn $\\sqrt{18} + \\sqrt{8}$.",
        "Đưa thừa số ra ngoài dấu căn rồi thu gọn: $\\sqrt{18} + \\sqrt{8} = 3\\sqrt{2} + 2\\sqrt{2} = 5\\sqrt{2}$.",
        "Kết hợp 2 bước rút gọn",
    ),

    # ---------------- GAME 10: CUBE ROOT CHALLENGE ----------------
    (10, 1): (
        "Căn bậc ba của 8 là bao nhiêu?",
        "Vì $2^3 = 8$ nên $\\sqrt[3]{8} = 2$. (Khối lập phương thể tích $V = 8$ có cạnh $a = 2$).",
        "Ô 1 · Căn bậc ba",
    ),
    (10, 2): (
        "Tính $\\sqrt[3]{27}$.",
        "Vì $3^3 = 27$ nên $\\sqrt[3]{27} = 3$. (Khối lập phương thể tích $V = 27$ có cạnh $a = 3$).",
        "Ô 2 · Căn bậc ba",
    ),
    (10, 3): (
        "Tính $\\sqrt[3]{-8}$.",
        "Vì $(-2)^3 = -8$ nên $\\sqrt[3]{-8} = -2$. Căn bậc ba của số âm là số âm.",
        "Ô 3 · Số âm",
    ),
    (10, 4): (
        "Tính $\\sqrt[3]{64}$.",
        "Vì $4^3 = 64$ nên $\\sqrt[3]{64} = 4$. (Khối lập phương thể tích $V = 64$ có cạnh $a = 4$).",
        "Ô 4 · Căn bậc ba",
    ),
    (10, 5): (
        "Số nào có căn bậc ba bằng 5?",
        "Lập phương hai vế: $5^3 = 5 \\times 5 \\times 5 = 125$, nên $\\sqrt[3]{125} = 5$.",
        "Ô 5 · Tìm thể tích",
    ),
    (10, 6): (
        "Tính $\\sqrt[3]{-27}$.",
        "Vì $(-3)^3 = -27$ nên $\\sqrt[3]{-27} = -3$.",
        "Ô 6 · Số âm",
    ),
    (10, 7): (
        "Tính $\\sqrt[3]{1000}$.",
        "Vì $10^3 = 1000$ nên $\\sqrt[3]{1000} = 10$. (Khối lập phương $V = 1000$ có cạnh $a = 10$).",
        "Ô 7 · Căn bậc ba",
    ),
    (10, 8): (
        "Căn bậc ba của một số âm có xác định trong tập số thực không?",
        "CÓ (Yes): Mọi số thực (dương, $0$ hay âm) đều có duy nhất một căn bậc ba trong tập số thực $\\mathbb{R}$.",
        "Ô 8 · Tính chất",
    ),

    # ---------------- GAME 11: TRIGONOMETRY WHEEL ----------------
    (11, 1): (
        "Cạnh dài nhất trong một tam giác vuông được gọi là gì?",
        "Trong tam giác vuông, cạnh đối diện góc vuông và dài nhất là **cạnh huyền (Hypotenuse)**.",
        "Vocabulary",
    ),
    (11, 2): (
        "Tỉ số nào là sin (sine) của góc nhọn $\\alpha$?",
        "Công thức: $\\sin \\alpha = \\dfrac{\\text{Cạnh đối (Opposite)}}{\\text{Cạnh huyền (Hypotenuse)}}$.",
        "Choose formula",
    ),
    (11, 3): (
        "Tỉ số nào là côsin (cosine) của góc nhọn $\\alpha$?",
        "Công thức: $\\cos \\alpha = \\dfrac{\\text{Cạnh kề (Adjacent)}}{\\text{Cạnh huyền (Hypotenuse)}}$.",
        "Choose formula",
    ),
    (11, 4): (
        "Tỉ số nào là tang (tangent) của góc nhọn $\\alpha$?",
        "Công thức: $\\tan \\alpha = \\dfrac{\\text{Cạnh đối (Opposite)}}{\\text{Cạnh kề (Adjacent)}}$.",
        "Choose formula",
    ),
    (11, 5): (
        "Trong một tam giác vuông, cạnh đối bằng 3 và cạnh huyền bằng 5. Tìm $\\sin \\alpha$.",
        "Áp dụng công thức $\\sin \\alpha = \\dfrac{\\text{Đối}}{\\text{Huyền}} = \\dfrac{3}{5}$.",
        "Calculate",
    ),
    (11, 6): (
        "Nếu $\\cos \\alpha = \\dfrac{4}{5}$ và cạnh huyền bằng 5 thì cạnh kề bằng bao nhiêu?",
        "Ta có $\\cos \\alpha = \\dfrac{\\text{Kề}}{\\text{Huyền}} \\Rightarrow \\dfrac{\\text{Kề}}{5} = \\dfrac{4}{5} \\Rightarrow \\text{Cạnh kề} = 4$.",
        "Calculate",
    ),
    (11, 7): (
        "Tỉ số lượng giác nào bằng 1 khi $\\alpha = 45^\\circ$?",
        "Khi $\\alpha = 45^\\circ$, tam giác vuông cân nên Cạnh đối $=$ Cạnh kề $\\Rightarrow \\tan 45^\\circ = \\dfrac{\\text{Đối}}{\\text{Kề}} = 1$.",
        "Identify sides",
    ),
    (11, 8): (
        "Nếu $\\sin \\alpha = \\dfrac{1}{2}$ và $\\alpha$ là góc nhọn, thì $\\alpha$ bằng bao nhiêu độ?",
        "Theo bảng giá trị lượng giác đặc biệt: $\\sin 30^\\circ = \\dfrac{1}{2} \\Rightarrow \\alpha = 30^\\circ$.",
        "Calculate",
    ),

    # ---------------- GAME 12: THE GEOMETRY EXPLORER ----------------
    (12, 1): (
        "Trong tam giác vuông, từ \"hypotenuse\" có nghĩa là gì?",
        "Hypotenuse nghĩa là **cạnh huyền** (cạnh nằm đối diện với góc vuông $90^\\circ$).",
        "Thử thách 1 · Từ vựng",
    ),
    (12, 2): (
        "Trong tam giác vuông, $\\sin \\alpha$ bằng tỉ số nào?",
        "Công thức tỉ số lượng giác: $\\sin \\alpha = \\dfrac{\\text{Cạnh đối (Opposite)}}{\\text{Cạnh huyền (Hypotenuse)}}$.",
        "Thử thách 2 · Công thức",
    ),
    (12, 3): (
        "Một tam giác vuông có cạnh huyền dài 10 cm và một góc nhọn bằng $30^\\circ$. Tính cạnh đối.",
        "Công thức: $\\text{Cạnh đối} = \\text{Huyền} \\times \\sin 30^\\circ = 10 \\times \\dfrac{1}{2} = 5\\text{ cm}$.",
        "Thử thách 3 · Hệ thức cạnh",
    ),
    (12, 4): (
        "Một tam giác vuông có cạnh kề dài 6 cm và góc nhọn $60^\\circ$. Tính cạnh huyền.",
        "Công thức: $\\cos 60^\\circ = \\dfrac{\\text{Kề}}{\\text{Huyền}} \\Rightarrow \\text{Huyền} = \\dfrac{6}{\\cos 60^\\circ} = \\dfrac{6}{0,5} = 12\\text{ cm}$.",
        "Thử thách 4 · Hệ thức cạnh",
    ),
    (12, 5): (
        "Một chiếc thang dài 5 m dựa vào tường, chân thang cách tường 3 m. Đầu thang chạm tường ở độ cao bao nhiêu?",
        "Áp dụng định lý Pythagore cho tam giác vuông: $h = \\sqrt{5^2 - 3^2} = \\sqrt{25 - 9} = \\sqrt{16} = 4\\text{ m}$.",
        "Thử thách 5 · Thang & Tường",
    ),
    (12, 6): (
        "Một cái cây đổ bóng dài 6 m trên mặt đất. Góc nâng của tia nắng mặt trời là $45^\\circ$. Tính chiều cao của cây.",
        "Công thức: $h = \\text{Bóng} \\times \\tan 45^\\circ = 6 \\times 1 = 6\\text{ m}$.",
        "Thử thách 6 · Cây & Bóng",
    ),
    (12, 7): (
        "Công thức nào dùng để tính cạnh đối khi biết cạnh huyền và góc nhọn $\\alpha$?",
        "Từ $\\sin \\alpha = \\dfrac{\\text{Đối}}{\\text{Huyền}}$ suy ra $\\text{Opposite} = \\text{Hypotenuse} \\times \\sin \\alpha$ (Cạnh đối $=$ Cạnh huyền $\\times \\sin \\alpha$).",
        "Thử thách 7 · Công thức",
    ),
    (12, 8): (
        "Một tòa nhà được quan sát từ điểm cách chân tòa nhà 10 m với góc nâng $45^\\circ$ (mắt người quan sát ngang mặt đất). Tính chiều cao tòa nhà.",
        "Công thức: $h = 10 \\times \\tan 45^\\circ = 10 \\times 1 = 10\\text{ m}$.",
        "Thử thách 8 · Tòa nhà",
    ),
}


def main():
    with open(GAMES_JSON, "r", encoding="utf-8") as f:
        games = json.load(f)

    enriched_count = 0
    for g in games:
        lnum = int(g["lesson_number"])
        g["keywords"] = KEYWORDS_BY_LESSON.get(lnum, [])
        for q in g["questions"]:
            qnum = int(q["question_number"])
            key = (lnum, qnum)
            assert key in ENRICHMENTS, f"Missing enrichment for {key}"
            p_vi, exp_vi, tag_vi = ENRICHMENTS[key]
            q["prompt_vi"] = p_vi
            q["explanation_vi"] = exp_vi
            q["tag_vi"] = tag_vi
            enriched_count += 1

    with open(GAMES_JSON, "w", encoding="utf-8") as f:
        json.dump(games, f, ensure_ascii=False, indent=2)

    print(f"Updated {GAMES_JSON}: {len(games)} games, {enriched_count} questions enriched.")

    # Sync directly to live Supabase lesson_games table
    env = {}
    with open(r"d:\Study-math\.env.local", "r", encoding="utf-8") as f:
        for line in f:
            line = line.strip()
            if "=" in line and not line.startswith("#"):
                k, v = line.split("=", 1)
                env[k.strip()] = v.strip().strip('"').strip("'")

    base_url = env["NEXT_PUBLIC_SUPABASE_URL"]
    secret_key = env["SUPABASE_SECRET_KEY"]
    headers = {
        "apikey": secret_key,
        "Authorization": f"Bearer {secret_key}",
        "Content-Type": "application/json",
        "Prefer": "return=minimal",
    }

    # Fetch lessons mapping lesson_number -> id
    req = urllib.request.Request(
        f"{base_url}/rest/v1/lessons?select=id,lesson_number",
        headers={"apikey": secret_key, "Authorization": f"Bearer {secret_key}"},
    )
    with urllib.request.urlopen(req) as resp:
        lessons = json.loads(resp.read().decode("utf-8"))
    lesson_id_by_num = {int(l["lesson_number"]): l["id"] for l in lessons}

    updated_db = 0
    for g in games:
        lnum = int(g["lesson_number"])
        lid = lesson_id_by_num.get(lnum)
        if not lid:
            print(f"SKIP L{lnum}: lesson_id not found in DB")
            continue

        game_config = {
            "special_note_vi": g.get("special_note_vi", ""),
            "keywords": g.get("keywords", []),
            "questions": g["questions"],
        }
        payload = json.dumps({"game_config": game_config}, ensure_ascii=False).encode("utf-8")
        patch_req = urllib.request.Request(
            f"{base_url}/rest/v1/lesson_games?lesson_id=eq.{lid}",
            data=payload,
            headers=headers,
            method="PATCH",
        )
        with urllib.request.urlopen(patch_req) as resp:
            if resp.status in (200, 204):
                updated_db += 1
            else:
                print(f"WARN L{lnum} PATCH status {resp.status}")

    print(f"Synced {updated_db}/{len(games)} games directly to live Supabase lesson_games!")


if __name__ == "__main__":
    main()
