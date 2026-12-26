// Ba câu mỗi chương: [câu hỏi, [đáp án ĐÚNG, sai, sai], giải thích].
// Đáp án đúng luôn viết đầu tiên, app.js trộn vị trí khi hiển thị. check.js kiểm độ dài và vị trí có cân không.
const QUIZ = [
[
  ['API chạy ở 90% công suất, latency trung bình 500 ms. Server nhanh gấp đôi, traffic giữ nguyên. Theo M/M/1, latency về khoảng bao nhiêu?', ['Khoảng 45 ms', 'Khoảng 250 ms', 'Khoảng 450 ms'], 'W = 1/(μ−λ). Ban đầu μ = 1, λ = 0,9 nên W tỉ lệ với 10. Sau đó μ = 2 nên W tỉ lệ với 1/1,1 ≈ 0,91, tức giảm 11 lần. Phần lớn 500 ms kia là chờ, không phải xử lý.'],
  ['Service nhận 400 rps, mỗi request giữ một DB connection trong 50 ms. Trung bình có bao nhiêu connection đang bận?', ['20 connection', '8 connection', '400 connection'], 'Little’s Law: L = λ × W = 400 × 0,05 = 20. Đây là mức trung bình, pool thật cần lớn hơn để chịu burst.'],
  ['App lưu session đăng nhập trong RAM. Bạn thêm server thứ hai sau load balancer thì điều gì dễ xảy ra nhất?', ['User thỉnh thoảng bị đăng xuất', 'Latency trung bình tăng gấp đôi', 'Database bị ghi trùng dữ liệu'], 'Request sau có thể rơi vào server không giữ session đó. Đưa session ra Redis hoặc dùng token để app thành stateless, rồi mới scale ngang được.']
],
[
  ['Một instance mất kết nối DB và trả 500 chỉ sau 2 ms. Load balancer dùng least requests, không có health check. Chuyện gì xảy ra?', ['Instance đó hút phần lớn traffic', 'Instance đó nhận ít request dần', 'Traffic vẫn chia đều các instance'], 'Trả lỗi nhanh nên số request đang xử lý luôn gần 0, trông như node rảnh nhất. Cần health check, hoặc passive check theo tỉ lệ lỗi.'],
  ['Các service gọi nhau bằng gRPC qua load balancer L4. Bạn thêm 3 pod mới nhưng chúng gần như không có tải. Vì sao?', ['Connection cũ vẫn dính vào pod cũ', 'Pod mới chưa có cache nên bị bỏ qua', 'L4 ưu tiên pod có IP nhỏ hơn'], 'gRPC dồn nhiều request lên một HTTP/2 connection sống lâu, còn L4 chỉ chia lúc mở connection. Dùng L7, client-side load balancing, hoặc giới hạn tuổi connection.'],
  ['Endpoint /health có truy vấn DB dùng chung. DB chậm 10 giây thì hậu quả xấu nhất là gì?', ['Mọi instance bị loại cùng một lúc', 'Load balancer chuyển sang round robin', 'Chỉ instance chậm nhất bị loại ra'], 'Khi mọi instance cùng phụ thuộc một thứ, check sâu biến sự cố một phần thành mất toàn bộ. Readiness nên phản ánh vấn đề riêng của instance đó.']
],
[
  ['Trang chủ cache một key, TTL 60 giây, 5.000 rps. Cứ mỗi phút CPU của DB lại vọt lên 100% trong vài giây. Sửa gì trước?', ['Thêm single-flight khi rebuild key', 'Tăng TTL của key lên 10 phút', 'Thêm một read replica cho DB'], 'Đây là stampede đúng lúc key hết hạn. TTL dài hơn chỉ làm nó thưa đi, mỗi lần vẫn nặng như cũ. Single-flight đưa hàng nghìn query về còn một query, hoặc một query mỗi instance.'],
  ['Lúc deploy, bạn nạp sẵn 100.000 key với cùng TTL 1 giờ. Đúng 1 giờ sau DB quá tải. Cách sửa rẻ nhất?', ['Cộng thêm jitter ngẫu nhiên vào TTL', 'Nạp lại toàn bộ cache mỗi 30 phút', 'Chuyển hết sang write-through cache'], 'Single-flight chỉ gộp request của cùng một key, còn đây là 100.000 key khác nhau hết hạn cùng lúc. Jitter rải thời điểm hết hạn ra.'],
  ['Update theo thứ tự: xóa cache trước, ghi DB sau. Rủi ro chính là gì?', ['Request khác nạp lại giá trị cũ vào cache', 'DB bị deadlock với tiến trình xóa cache', 'Cache giữ cả hai phiên bản của một key'], 'Giữa hai bước, một lượt đọc sẽ miss, đọc giá trị cũ từ DB và ghi lại vào cache. Nó nằm đó đến hết TTL. Vì vậy nên ghi DB trước, xóa cache sau.']
],
[
  ['Consumer lag của Kafka tăng đều cả ngày lẫn đêm suốt một tuần. Cách xử lý nào đúng bản chất?', ['Tăng throughput của consumer', 'Tăng retention của topic', 'Tăng batch size của producer'], 'Lag tăng cả lúc thấp điểm nghĩa là tải trung bình đã vượt công suất tiêu thụ. Queue chỉ san phẳng đỉnh tải, không cứu được trường hợp này.'],
  ['Topic có 6 partition, consumer group có 6 consumer và vẫn chậm. Bạn tăng lên 12 consumer thì sao?', ['6 consumer mới ngồi không', 'Throughput tăng gần gấp đôi', 'Mỗi message bị xử lý hai lần'], 'Trong một group, mỗi partition chỉ giao cho một consumer. Muốn song song hơn thì tăng partition, hoặc xử lý song song bên trong consumer.'],
  ['Một message sai định dạng làm consumer văng lỗi, được trả lại queue, rồi lại văng lỗi mãi. Nên làm gì?', ['Chuyển sang dead-letter sau vài lần thử', 'Bỏ qua message và ghi nhận là thành công', 'Tăng thời gian chờ giữa các lần thử lại'], 'Đây là poison message: thử bao nhiêu lần cũng hỏng. Dead-letter queue giữ lại để điều tra mà không chặn message khác. Ack luôn thì mất dữ liệu trong im lặng.']
],
[
  ['Thao tác nào gọi lại nhiều lần vẫn an toàn?', ['SET status = \'PAID\' WHERE id = 7', 'SET balance = balance - 50 WHERE id = 7', 'INSERT INTO logs (msg) VALUES (\'paid\')'], 'Gán giá trị tuyệt đối thì chạy bao nhiêu lần cũng ra cùng trạng thái. Phép trừ và INSERT không có unique key đều cộng dồn.'],
  ['Client sinh một idempotency key mới cho mỗi lần retry. Kết quả là gì?', ['Vẫn có thể bị trừ tiền hai lần', 'Server từ chối mọi lần retry', 'Server trả lại response đã lưu'], 'Server chỉ nhận ra bản lặp nhờ key giống nhau. Key phải gắn với một ý định của người dùng và giữ nguyên qua mọi lần thử.'],
  ['Cùng một key, nhưng lần hai số tiền đổi từ 50.000đ thành 90.000đ. Server nên làm gì?', ['Từ chối và báo key bị dùng lại sai', 'Trả lại response 50.000đ đã lưu', 'Trừ thêm phần chênh lệch 40.000đ'], 'Trả response cũ sẽ khiến client tưởng đã trả 90.000đ. Lưu hash của nội dung cạnh key, thấy khác thì báo lỗi, thường là 422.']
],
[
  ['User đổi avatar, trang reload vẫn thấy ảnh cũ, F5 lần nữa mới thấy ảnh mới. Cách sửa hợp lý nhất?', ['Người vừa ghi thì đọc từ leader một lúc', 'Chuyển toàn bộ sang sync replication', 'Bỏ hết replica, chỉ đọc từ leader'], 'Chỉ người vừa ghi cần thấy ngay. Read-your-writes sửa đúng chỗ đó mà không bắt mọi lượt ghi phải chậm lại.'],
  ['Async replication, lag 3 giây. Leader cháy ổ cứng và replica được đưa lên thay. Điều gì có thể xảy ra?', ['Mất các lượt ghi trong vài giây cuối', 'Không mất gì vì replica có đủ log', 'Mất toàn bộ dữ liệu của ngày hôm đó'], 'Leader đã báo thành công cho client trước khi replica nhận được. Những lượt ghi đó biến mất. Chấp nhận mất bao nhiêu chính là RPO.'],
  ['CPU của DB leader ở mức 95%, trong đó 80% là lượt ghi. Thêm 3 read replica có giúp nhiều không?', ['Không, vì tải ghi vẫn ở leader', 'Có, tải leader giảm còn một phần tư', 'Có, vì replica nhận bớt lượt ghi'], 'Replica chỉ gánh được phần đọc, tức khoảng 20%. Tải ghi cần tối ưu index và batch, máy to hơn, hoặc sharding.']
],
[
  ['Bảng orders của SaaS cần shard. Hầu hết query lọc theo tenant_id, và một tenant chiếm 40% dữ liệu. Chọn key nào?', ['tenant_id, tách riêng tenant lớn', 'order_id, để dữ liệu thật đều', 'order_date, để dễ xóa dữ liệu cũ'], 'order_id rất đều nhưng mỗi query theo tenant phải hỏi mọi shard. order_date dồn lượt ghi hôm nay vào một shard. tenant_id giữ query trong một shard, tenant ngoại cỡ thì chia tiếp.'],
  ['Hệ thống dùng hash(key) % N, tăng từ 9 lên 10 node. Khoảng bao nhiêu key phải chuyển chỗ?', ['Khoảng 90%', 'Khoảng 10%', 'Khoảng 50%'], 'Key chỉ ở yên khi dư của phép chia cho 9 và cho 10 bằng nhau, tức khoảng 1/10 số key. Consistent hashing đảo tỉ lệ này: chỉ chuyển khoảng 10%.'],
  ['Hash phân tán rất đều, nhưng một shard vẫn quá tải vì bài đăng của một người nổi tiếng. Nên làm gì?', ['Cache riêng key đó hoặc tách thành key con', 'Tăng số virtual node cho mỗi shard', 'Đổi sang hàm hash phân tán đều hơn'], 'Đây là hot key: một key duy nhất luôn nằm trọn trong một shard. Virtual node và hàm hash chỉ san đều các key, không chia được một key.']
],
[
  ['Service có 200 thread đồng bộ, nhận 100 rps, mọi request đều gọi một downstream bị treo. Timeout 30 giây. Bao lâu thì cạn thread?', ['Khoảng 2 giây', 'Khoảng 30 giây', 'Khoảng 200 giây'], 'Mỗi giây có 100 thread bị giữ, và chưa thread nào được trả trước giây 30. 200/100 = 2 giây.'],
  ['A gọi B, B gọi C. Mỗi tầng tự retry, tổng cộng 3 lần thử. C đang quá tải thì nhận tối đa bao nhiêu lượt gọi cho một request?', ['9 lượt', '3 lượt', '6 lượt'], 'A thử B 3 lần, mỗi lần B thử C 3 lần, thành 9. Đúng lúc C yếu nhất thì tải lại nhân lên. Chỉ nên retry ở một tầng.'],
  ['Circuit breaker đang open. Cách trả lời nào hợp lý cho ô “gợi ý món” trên trang chủ?', ['Hiện danh sách bán chạy lấy từ cache', 'Báo lỗi 500 cho toàn bộ trang chủ', 'Giữ request chờ đến khi breaker đóng'], 'Gợi ý món là tính năng phụ, nên cho xuống cấp nhẹ nhàng. Chờ breaker đóng sẽ tái tạo đúng vấn đề mà breaker sinh ra để tránh.']
],
[
  ['Code gọi SaveChanges() vào SQL Server, rồi Publish() lên Kafka. Thỉnh thoảng warehouse thiếu đơn. Sửa thế nào?', ['Dùng outbox table hoặc CDC từ log', 'Publish trước rồi mới lưu vào DB', 'Bọc Publish() trong retry 3 lần'], 'Process có thể chết giữa hai lệnh, và retry trong memory chết theo. Đảo thứ tự lại sinh ra đơn ma. Outbox và CDC chỉ có một lần ghi atomic.'],
  ['Query nào hưởng lợi nhiều nhất khi chuyển từ row store sang column store?', ['SUM(amount) theo tháng, 3 năm', 'SELECT * WHERE order_id = 214', 'UPDATE trạng thái một đơn hàng'], 'Nó quét rất nhiều dòng nhưng chỉ cần vài cột. Lấy trọn một dòng hoặc sửa một dòng là sân của row store.'],
  ['CDC gửi lại một event cũ của đơn 214 sau khi event mới đã được áp dụng. MERGE cần gì để không ghi lùi?', ['Chỉ ghi khi LSN mới lớn hơn LSN đã lưu', 'Chỉ ghi khi order_id đã có trong bảng', 'Chỉ ghi khi event đến sau nửa đêm'], 'LSN tăng theo thứ tự commit trên database nguồn. So LSN giúp bỏ qua cả event lặp lẫn event đến trễ.']
],
[
  ['Cần tính lại 90 ngày. Task đang INSERT với điều kiện day = CURRENT_DATE - 1. Phải sửa gì trước?', ['Nhận ngày từ scheduler, ghi đè partition', 'Tăng số lần retry và thời gian chờ', 'TRUNCATE bảng rồi chạy task 90 lần'], 'CURRENT_DATE khiến cả 90 lượt cùng tính một ngày, còn INSERT thì cộng dồn. TRUNCATE không sửa được lỗi ngày, lại làm dashboard trắng.'],
  ['ordered_at lưu theo UTC. Báo cáo ngày của Việt Nam dùng CAST(ordered_at AS DATE). Đơn lúc 6 giờ sáng ngày 10 rơi vào ngày nào?', ['Ngày 9', 'Ngày 10', 'Ngày 11'], '6 giờ sáng giờ Việt Nam là 23 giờ hôm trước theo UTC. Hãy lọc theo khoảng [đầu ngày, đầu ngày sau) đã quy đổi sang UTC.'],
  ['Job chạy đúng 0 giờ, đôi khi thiếu các đơn lúc 23:58. Lần chạy vẫn báo thành công. Nên thêm gì?', ['Bước chờ CDC đọc qua mốc 0 giờ', 'Thêm retry khi task bị lỗi', 'Chạy task hai lần liên tiếp'], 'Task không lỗi nên retry không kích hoạt. Dữ liệu chưa đến kịp, vì vậy cần một sensor kiểm tra độ tươi trước khi tính.']
],
[
  ['99% event đến trong 2 phút, 1% trễ tới 6 giờ. Dashboard cần nhanh, kế toán cần đúng. Chọn gì?', ['Watermark ngắn, batch đêm tính lại', 'Watermark 6 giờ cho cả hai bên', 'Dùng processing time cho cả hai'], 'Hai người dùng có hai yêu cầu khác nhau. Watermark dài còn làm state phình to trong memory.'],
  ['App offline 30 phút rồi gửi dồn 500 event. Dashboard theo processing time sẽ cho thấy gì?', ['Một đỉnh giả lúc app có mạng lại', 'Các event nằm đúng lúc xảy ra', 'Thiếu hẳn 500 event trên biểu đồ'], 'Processing time gán event vào lúc hệ thống nhận được. Event không mất, chỉ nằm sai chỗ, nên trông như tải tăng vọt.'],
  ['Spark đặt watermark 45 phút, output mode append. Nửa đêm không còn event nào tới. Cửa sổ cuối cùng sẽ ra sao?', ['Chưa phát ra cho đến khi có event mới', 'Tự phát ra sau đúng 45 phút đồng hồ', 'Bị xóa và tính lại vào sáng hôm sau'], 'Watermark của Spark tính từ event time lớn nhất đã thấy, không theo đồng hồ. Không có event mới thì nó đứng yên.']
],
[
  ['Bảng 50 GB, 3 năm, partition theo (ngày, 12 cơ sở, giờ). Query theo ngày chậm dù pruning vẫn chạy. Vì sao?', ['File quá nhỏ, chỉ khoảng 160 KB', 'Thiếu index trên cột ngày', 'Parquet nén kém với dữ liệu nhỏ'], '1.095 × 12 × 24 ≈ 315.000 partition. Mở file tốn hơn đọc. Với cỡ này, partition theo tháng rồi sort theo ngày là đủ.'],
  ['Bảng đã partition theo ngày. Nhiều query lọc thêm customer_id, vốn có hàng triệu giá trị. Nên làm gì?', ['Sort hoặc cluster theo customer_id', 'Partition thêm theo customer_id', 'Tách mỗi khách thành một bảng riêng'], 'Sort làm min/max của mỗi row group hẹp lại, nên engine bỏ qua được phần không liên quan mà không đẻ ra file nhỏ.'],
  ['Streaming ghi Parquet mỗi 10 giây vào partition hôm nay. Sau một ngày cần việc bảo trì nào nhất?', ['Compaction gộp file nhỏ lại', 'Đổi codec từ zstd sang gzip', 'Tăng số partition trong ngày'], 'Mỗi 10 giây ít nhất một file, tức hơn 8.600 file mỗi ngày. Gộp lại thành file vài trăm MB, chạy định kỳ.']
],
[
  ['Upstream đổi status từ "PAID" thành "paid". Pipeline vẫn xanh nhưng doanh thu bằng 0. Phòng cách nào sớm nhất?', ['Contract test trong CI của upstream', 'Bọc cột status trong hàm UPPER()', 'Cảnh báo khi pipeline chạy quá lâu'], 'Contract chặn thay đổi trước khi deploy. UPPER chỉ vá đúng trường hợp này, mai họ đổi thành "completed" là lại hỏng.'],
  ['Check doanh thu lệch 30% so với hôm qua réo mỗi thứ Bảy và thứ Hai, trong khi dữ liệu đúng. Nên sửa gì?', ['So với cùng thứ của các tuần trước', 'Nâng ngưỡng cảnh báo lên 200%', 'Tắt check vào thứ Bảy và thứ Hai'], 'Dữ liệu có tính mùa vụ theo tuần, nên baseline cũng phải theo tuần. Ngưỡng 200% sẽ bỏ lọt cả khi mất nửa số đơn.'],
  ['Data của đêm nay không qua được quality gate. Bảng mart nên ở trạng thái nào khi chị Thu mở máy?', ['Giữ số của hôm trước, ghi rõ ngày', 'Hiện số mới kèm dấu hỏi bên cạnh', 'Để bảng trống đến khi sửa xong'], 'Đây là write-audit-publish: chỉ swap sang mart khi đạt. Số cũ có ghi ngày vẫn dùng được, còn số sai thì dẫn tới quyết định sai.']
],
[
  ['Top-5 có đúng câu “Thời hạn là 12 tháng”, nhưng chunk không cho biết của sản phẩm nào. Sửa gì trước?', ['Thêm tên sản phẩm vào từng chunk', 'Đổi sang model có context lớn hơn', 'Tăng số chunk lấy ra từ 5 lên 50'], 'Thông tin định danh đã mất ngay từ lúc cắt, nên model nào cũng phải đoán. Lấy thêm chunk còn kéo theo thời hạn của sản phẩm khác.'],
  ['Tài liệu 2.000 trang, mỗi ngày đổi vài trang. Làm sao re-index mà không embed lại tất cả?', ['So content hash của từng chunk', 'So ngày tạo của cả tài liệu', 'Chỉ index lại vào cuối tháng'], 'Hash không đổi thì giữ embedding cũ. Nhớ xóa cả những chunk không còn trong bản mới, nếu không bot sẽ trích dẫn nội dung đã bỏ.'],
  ['Chunk bị cắt giữa câu làm mất ý. Bạn thêm overlap 20%. Vấn đề nào vẫn còn nguyên?', ['Chunk xa heading vẫn mất tên mục', 'Câu ngắn ở ranh giới vẫn bị cắt đôi', 'Các chunk vẫn không trùng nội dung'], 'Overlap cứu được câu ngắn nằm ở ranh giới, nhưng heading ở cách đó vài đoạn thì không với tới. Cần cắt theo cấu trúc và chép heading vào chunk.']
],
[
  ['Recall@5 là 95%, nhưng người dùng vẫn chê câu trả lời sai. Bước hợp lý tiếp theo?', ['Đo xem câu trả lời có bám chunk không', 'Tăng số chunk lấy ra lên 20 cho chắc', 'Đổi sang vector database nhanh hơn'], 'Retrieval đã lấy đúng trong 95% trường hợp, nên hãy đo riêng bước sinh câu trả lời. Cũng nên xem golden set có giống câu hỏi thật không.'],
  ['Bạn đặt ngưỡng 0,5 lên điểm RRF để từ chối câu lạc đề. Kết quả là gì?', ['Bot từ chối mọi câu hỏi', 'Bot từ chối đúng câu lạc đề', 'Bot trả lời mọi câu hỏi'], 'Với k = 60 và hai danh sách, điểm RRF cao nhất chỉ khoảng 2/61 ≈ 0,033. Nó chỉ nói về thứ hạng, không nói về mức liên quan.'],
  ['Khách tìm mã “P07”. BM25 xếp đúng hạng 1, còn cosine cao nhất chỉ 0,46. Nên quyết định trả lời dựa vào đâu?', ['Điểm reranker của từng chunk', 'Cosine phải vượt ngưỡng 0,5', 'Tổng điểm BM25 và điểm cosine'], 'Ngưỡng cosine sẽ vứt mất kết quả đúng mà BM25 tìm được. Reranker đọc cả câu hỏi lẫn chunk nên chấm được cả hai nguồn trên cùng một thang.']
],
[
  ['Cụm 4 node cần đa số để ghi. Bao nhiêu node chết thì cụm ngừng ghi?', ['2 node', '1 node', '3 node'], 'Đa số của 4 là 3, nên mất 2 node là không đủ. Cụm 3 node cũng chỉ chịu được 1 node chết, vì vậy node thứ tư không giúp gì thêm.'],
  ['Job giữ lock có hạn 15 giây, bị GC dừng 20 giây rồi tỉnh dậy và ghi tiếp. Cách nào chặn được chắc chắn?', ['Nơi lưu dữ liệu từ chối token cũ', 'Job kiểm tra lock trước khi ghi', 'Tăng hạn của lock lên 60 giây'], 'Job có thể dừng ngay sau bước kiểm tra. Tăng hạn chỉ làm chuyện này hiếm hơn. Chỉ nơi nhận dữ liệu mới biết đã có token mới hơn.'],
  ['Timeout phát hiện leader chết giảm từ 30 giây xuống 1 giây. Rủi ro mới là gì?', ['Failover nhầm khi mạng chập chờn', 'Mất nhiều dữ liệu hơn mỗi lần', 'Không bầu được leader mới nữa'], 'Một lần GC dài hoặc nghẽn mạng ngắn cũng vượt quá 1 giây. Mỗi lần failover nhầm lại là một lần gián đoạn thật.']
],
[
  ['Rate limit theo IP làm cả một công ty bị chặn dù ai cũng dùng bình thường. Nên sửa gì?', ['Đếm theo tài khoản đã đăng nhập', 'Đổi sang thuật toán token bucket', 'Gấp đôi giới hạn của mỗi địa chỉ'], 'Cả công ty đi ra chung một IP. Vấn đề nằm ở key, không ở thuật toán. Gấp đôi giới hạn thì công ty lớn hơn vẫn bị chặn.'],
  ['Giới hạn 100 request mỗi phút kiểu fixed window. Trong 2 giây, một client có thể gửi lọt tối đa bao nhiêu?', ['200 request', '100 request', '120 request'], '100 request ở giây cuối của phút này, rồi 100 request ở giây đầu của phút sau. Sliding window hoặc token bucket tránh được chuyện đó.'],
  ['Cả hệ thống quá tải 30% dù không ai vượt giới hạn riêng. Việc nào nên làm?', ['Bỏ bớt request ít quan trọng', 'Hạ giới hạn riêng của mọi người', 'Nhận hết rồi xếp vào hàng đợi'], 'Đó là load shedding: hi sinh gợi ý món để giữ thanh toán. Xếp hàng khi quá tải kéo dài chỉ khiến mọi người cùng timeout.']
],
[
  ['Ba server có p99 lần lượt là 100, 120 và 800 ms. p99 của cả hệ thống là bao nhiêu?', ['Chưa đủ dữ liệu để tính', '340 ms, lấy trung bình', '800 ms, lấy giá trị lớn nhất'], 'Nó phụ thuộc vào phân phối và lượng traffic của từng server. Hãy gộp histogram của cả ba rồi mới tính p99.'],
  ['SLO là 99,9% request thành công trong 30 ngày. Tỉ lệ lỗi hiện tại là 1%. Bao lâu thì hết error budget?', ['Khoảng 3 ngày', 'Khoảng 10 ngày', 'Khoảng 30 ngày'], 'Được phép lỗi 0,1%, đang lỗi 1%, tức burn rate là 10. 30 ngày / 10 = 3 ngày.'],
  ['Bạn muốn biết khách nào gặp đơn chậm nhất. Nên ghi customer_id vào đâu?', ['Thuộc tính của span trong trace', 'Label của metric thời gian nấu', 'Tên của metric cho từng khách'], 'Mỗi giá trị label tạo một time series mới. Một triệu khách sẽ làm hệ thống metrics quá tải. Trace và log sinh ra để chứa loại giá trị này.']
],
[
  ['Đề bài: “thiết kế hệ thống bán vé”. Việc đầu tiên nên làm là gì?', ['Hỏi rõ quy mô và ràng buộc', 'Vẽ load balancer và các service', 'Chọn database phù hợp nhất'], 'Bán 100 vé và bán 10 triệu vé là hai bài khác nhau. Chưa có con số và ràng buộc thì mọi hộp vẽ ra đều là đoán.'],
  ['10.000 đơn, mỗi đơn 1 KB, tranh nhau một dòng tồn kho. Sharding bảng đơn hàng giúp được gì?', ['Gần như không giúp được gì', 'Giảm tranh chấp ở dòng tồn kho', 'Giảm dung lượng trên mỗi máy'], 'Nút thắt là khóa trên một dòng tồn kho, không phải bảng đơn. 10 MB thì cũng không có áp lực dung lượng. Hãy điều tiết lượt vào trước.'],
  ['Chỗ hết hạn lúc 10:00, vé đã bán cho người khác. Lúc 10:03 cổng thanh toán báo khách cũ đã trả tiền. Làm gì?', ['Tự động hoàn tiền và báo khách', 'Cấp vé vì khách đã trả tiền rồi', 'Bỏ qua vì chỗ đó đã hết hạn'], 'Cấp vé thì bán quá số suất, bỏ qua thì giữ tiền mà không giao hàng. Trường hợp này chắc chắn xảy ra, nên phải thiết kế sẵn từ đầu.']
]
];
