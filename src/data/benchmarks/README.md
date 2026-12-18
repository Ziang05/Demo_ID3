# Independent expected results

`expected.json` chứa hằng số tính tay, không sinh bằng engine hay audit script.

Catalog ứng dụng chỉ hiển thị chín benchmark. JSON zero-gain, conflicting và no-features đã chuyển vào `tests/fixtures/id3` vì chỉ phục vụ kiểm thử core với vector mâu thuẫn; expected của chúng vẫn giữ để kiểm tra độc lập, không nạp vào app.

- Pure/empty: H=0. Balanced/perfect/tie: H=1; tách hai nhãn thuần -> weighted H=0, Gain=1.
- Multi-value: 3 nhãn có p=1/3 -> H=log2(3)=1.584962500721156. Ba lá thuần -> Gain=H.
- XOR: mỗi feature tạo hai tập 1 no + 1 yes -> weighted H=1, Gain=0; chia feature thứ hai -> bốn lá thuần. Cây có 1+2+4=7 nút, depth 2.
- Zero-gain: giá trị duy nhất giữ H=1 -> Gain=0; một decision và một lá hết feature. Đây là vector mâu thuẫn.
- Conflicting: 1 no + 2 yes -> H=0.9182958340544896; a=0 có 1 no+1 yes, a=1 có 1 yes -> weighted H=2/3; Gain=0.2516291673878229.
- No features: 1 no + 2 yes -> majority yes; 1 lá, depth=0.
- Empty branch: hai mẫu như balanced, thêm allowed value unused -> một lá empty majority cha no do hòa theo Unicode.

Play Tennis đối chiếu 14 dòng [CSV tham khảo](https://github.com/shazizisazi/Datasets/blob/main/play_tennis.csv), tên cột temp đổi thành temperature. Các số đếm độc lập:

| Feature | Các nhóm (Yes, No) | Weighted H | Gain |
| --- | --- | --- | --- |
| outlook | Sunny (2,3), Overcast (4,0), Rain (3,2) | 0.6935361388961918 | 0.24674981977443933 |
| temperature | Hot (2,2), Mild (4,2), Cool (3,1) | 0.9110633930116763 | 0.02922256565895487 |
| humidity | High (3,4), Normal (6,1) | 0.7884504573082896 | 0.15183550136234159 |
| wind | Weak (6,2), Strong (3,3) | 0.8921589282623617 | 0.04812703040826949 |

Root H(9 Yes,5 No)=0.9402859586706311. Outlook thắng; Sunny chọn humidity, Rain chọn wind, Overcast đã thuần. Số nút 1+3+4=8; 5 lá, max depth 2, trung bình (4×1 + 10×2)/14=12/7 câu hỏi. Không đồng nhất với accuracy trên mẫu chưa thấy.
