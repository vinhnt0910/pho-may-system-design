// Nội dung truyện. Thêm chương: thêm một object vào mảng này và một sim cùng thứ tự trong sims.js.
const CHAPTERS = [
{
  title: 'Nồi nước dùng duy nhất', tech: 'Capacity, latency và scaling',
  hook: 'Quán mới lên báo. Bếp chưa hỏng gì cả, nhưng khách bắt đầu bỏ về.',
  story: `
<p>Sáu giờ sáng thứ Hai, cô Mây mở cửa như mười hai năm nay: một nồi nước dùng, một bếp là bác Đạt, mỗi phút ra được sáu bát.</p>
<p>Bình thường mỗi phút có ba khách. Hôm nay một bài báo về quán được chia sẻ khắp nơi, và mỗi phút có năm khách rưỡi.</p>
<p>“Vẫn dưới sáu mà,” cô Mây nói. “Bếp vẫn kịp, sao hàng dài ra tận đầu ngõ?”</p>
<p>Khoa, cháu cô, vừa nghỉ việc ở một công ty phần mềm, đứng đếm một lúc rồi vẽ lên tờ giấy lau bàn. “Vì khách không đến đều cô ạ. Có phút chẳng ai vào, bác Đạt đứng chơi, mà thời gian đó không để dành được. Phút sau chín người vào cùng lúc thì phải chờ. Bếp càng sát mức tối đa, càng ít khoảng trống để gỡ hàng.”</p>
<p>“Thế mua nồi to hơn?”</p>
<p>“Được, nhưng cái nồi to nhất chợ cũng chỉ to đến thế. Mà nồi thủng là cả quán nghỉ. Hoặc mình thuê thêm bếp.”</p>
<p>Bác Đạt chùi tay vào tạp dề: “Thuê thêm thì khách biết đứng hàng nào?”</p>
<p>Khoa ngẩng lên. Đó là một câu hỏi hay, và nó sẽ thành rắc rối của ngày mai.</p>`,
  simTitle: 'Tăng khách từ từ và nhìn đoạn cuối đường cong',
  map: [['Khách bước vào','Request'],['Bác Đạt','Server (hoặc một worker thread)'],['Số bát mỗi phút','Throughput'],['Từ lúc xếp hàng đến lúc có phở','Latency'],['Mua nồi to hơn','Vertical scaling'],['Thuê thêm bếp','Horizontal scaling']],
  points: ['<b>Latency tăng phi tuyến.</b> Với một server, thời gian trung bình là 1/(μ−λ). Từ 50% lên 90% tải, latency gấp 5 lần. Vì thế nên đặt ngưỡng autoscale quanh 60–70%, không đợi 95%.','<b>Little’s Law: L = λ × W.</b> Số request đang nằm trong hệ thống bằng tốc độ đến nhân thời gian xử lý. Dùng nó để ước lượng connection pool và số instance.','<b>Vertical trước, horizontal sau.</b> Máy to hơn thì đơn giản, không phải sửa code, nhưng có trần và là single point of failure. Scale ngang đòi app phải stateless.'],
  file: 'CapacityEstimate.cs',
  code: `// Back-of-the-envelope: 10M request/ngày, giờ cao điểm gấp 3 trung bình
double peakRps    = 10_000_000 / 86_400.0 * 3;   // ≈ 347 rps
double concurrent = peakRps * 0.200;             // Little's Law, W = 200 ms → ≈ 69

const int    perInstance = 50;    // concurrency mỗi instance chịu được, đo bằng load test
const double targetLoad  = 0.7;   // chừa 30% cho burst

int needed = (int)Math.Ceiling(concurrent / (perInstance * targetLoad)); // 2
int deploy = needed + 1;                                                // N+1: chết một máy vẫn sống`,
  quiz: [{q:'API chạy ở 90% công suất, latency trung bình 500 ms. Tăng gấp đôi tốc độ xử lý của server, traffic giữ nguyên. Theo mô hình M/M/1, latency về khoảng bao nhiêu?',a:['Khoảng 250 ms, vì nhanh gấp đôi','Khoảng 45 ms','Vẫn 500 ms, vì traffic không đổi'],c:1,e:'W = 1/(μ−λ). Ban đầu μ=1, λ=0,9 nên W tỉ lệ với 1/0,1 = 10. Sau đó μ=2 nên W tỉ lệ với 1/1,1 ≈ 0,91. Giảm 11 lần, còn khoảng 45 ms. Phần lớn 500 ms kia là chờ, không phải xử lý.'}]
},
{
  title: 'Người xếp khách', tech: 'Load balancer',
  hook: 'Ba bếp, một người chỉ đường, và một cái bếp gas dở chứng.',
  story: `
<p>Thứ Ba, quán có ba bếp. Ngày đầu, khách nào cũng chen vào hàng bác Đạt vì quen mặt. Hai bếp mới đứng nhìn nhau.</p>
<p>Khoa nhờ Hiền đứng ở cửa. Hiền chỉ tay rất đều: “Anh bếp một, chị bếp hai, bác bếp ba, anh bếp một…” Cả buổi sáng trơn tru.</p>
<p>Đến mười giờ, bếp hai bị yếu gas, một bát mất gấp ba thời gian. Hiền vẫn chỉ tay đều như máy. Hàng ở bếp hai dài dần ra cửa, trong khi bếp một bắt đầu rảnh.</p>
<p>“Em chia công bằng mà!” Hiền phân bua.</p>
<p>“Công bằng về số người,” Khoa nói, “nhưng không công bằng về thời gian. Em đừng đếm lượt nữa, nhìn xem hàng nào ngắn nhất thì chỉ vào đó.”</p>
<p>Hiền làm theo và hàng cân lại. Rồi bếp ba tắt hẳn, người đứng bếp chỉ biết xua tay: “Hết phở!” Khách bị đuổi đi ngay nên hàng ở đó luôn trống. Mà hàng trống thì Hiền lại càng chỉ người vào.</p>
<p>Mười phút sau, hai chục người ra về tay không. Khoa đập trán: “Phải có ai đi hỏi từng bếp còn sống không đã, rồi mới nhìn hàng.”</p>`,
  simTitle: 'Làm chậm một bếp, tắt một bếp, đổi cách chia',
  map: [['Hiền','Load balancer'],['Chỉ lần lượt','Round robin'],['Nhìn hàng ngắn nhất','Least connections / least requests'],['Đi hỏi từng bếp','Active health check'],['Bếp ba hút khách rồi đuổi đi','Black hole: node lỗi nhanh nên trông như rảnh nhất']],
  points: ['<b>Round robin</b> đủ tốt khi các request và server gần giống nhau. Khi thời gian xử lý lệch nhiều, chọn <b>least requests</b>.','<b>Power of two choices:</b> chọn ngẫu nhiên hai node rồi lấy node ít tải hơn. Gần tốt bằng least requests mà không cần trạng thái toàn cục chính xác, hợp khi có nhiều load balancer.','<b>L4 hay L7:</b> L4 chia theo TCP connection, nhanh và rẻ. L7 hiểu HTTP nên route được theo path và retry được. gRPC giữ connection lâu nên thường cần L7.','<b>Bản thân load balancer</b> cũng là single point of failure. Cần ít nhất hai cái, đứng sau virtual IP hoặc DNS.'],
  file: 'appsettings.json (YARP)',
  code: `{
  "ReverseProxy": {
    "Routes": {
      "orders": { "ClusterId": "kitchen", "Match": { "Path": "/orders/{**rest}" } }
    },
    "Clusters": {
      "kitchen": {
        "LoadBalancingPolicy": "LeastRequests",
        "HealthCheck": {
          "Active": {
            "Enabled": true,
            "Interval": "00:00:05",
            "Timeout": "00:00:02",
            "Policy": "ConsecutiveFailures",
            "Path": "/health/ready"
          }
        },
        "Destinations": {
          "k1": { "Address": "http://10.0.0.11:8080/" },
          "k2": { "Address": "http://10.0.0.12:8080/" },
          "k3": { "Address": "http://10.0.0.13:8080/" }
        }
      }
    }
  }
}`,
  quiz: [{q:'Một instance mất kết nối DB và trả 500 chỉ sau 2 ms. Load balancer dùng least requests, không có health check. Chuyện gì xảy ra?',a:['Instance đó nhận ít request hơn vì đang lỗi','Mỗi instance vẫn nhận phần đều nhau','Instance đó hút phần lớn traffic và làm lỗi hàng loạt'],c:2,e:'Trả lỗi nhanh nên số request đang xử lý luôn gần 0, trông như node rảnh nhất. Health check, và passive check theo tỉ lệ lỗi, sẽ loại nó ra.'}]
},
{
  title: 'Khay thịt thái sẵn', tech: 'Cache, TTL và stampede',
  hook: 'Thái sẵn thì nhanh. Vấn đề là lúc cái khay vừa hết.',
  story: `
<p>Khoa bấm giờ và phát hiện bếp mất nhiều thời gian nhất ở một việc lặp đi lặp lại: chạy xuống kho lạnh, lấy tảng bò, thái một đĩa tái. Mười khách thì tám người gọi tái.</p>
<p>“Thái sẵn một khay để ngay cạnh nồi,” Khoa đề nghị. Từ chỗ mất ba phút, giờ chỉ cần với tay.</p>
<p>“Nhưng thịt để lâu là thâm,” cô Mây cau mày. “Khay nào quá hai mươi phút là bỏ, thái khay mới.”</p>
<p>Quy định rất hợp lý cho đến tám giờ sáng, giờ đông nhất. Khay vừa bị bỏ đúng lúc hai mươi khách cùng gọi tái. Cả bếp nhìn cái khay trống, rồi tất cả cùng lao xuống kho. Cửa kho kẹt cứng, và mỗi người lên lại mang theo một khay thịt y hệt nhau.</p>
<p>“Chỉ một người đi thôi!” Khoa gọi với theo. “Những người khác đứng chờ khay của người đó!”</p>
<p>Chiều hôm ấy, cô Mây đổi sang loại thịt mới, nhưng khách vẫn nhận thịt cũ thêm mười lăm phút vì chẳng ai nghĩ đến việc dọn khay. Khoa viết lên tường: <i>Đổi hàng thì phải dọn khay.</i></p>`,
  simTitle: 'Chỉnh hạn dùng của khay và nhìn kho lạnh',
  map: [['Khay thịt cạnh nồi','Cache (Redis, in-memory)'],['Kho lạnh','Database'],['Bỏ khay sau hai mươi phút','TTL'],['Cả bếp cùng lao xuống kho','Cache stampede'],['Một người đi, mọi người chờ','Single-flight / request coalescing'],['Đổi hàng thì dọn khay','Invalidate on write']],
  points: ['<b>TTL là thỏa thuận về độ cũ.</b> TTL dài thì hit ratio cao nhưng dữ liệu cũ lâu hơn. Hãy hỏi business “sai trong bao lâu thì chấp nhận được?” trước khi chọn số.','<b>Cache-aside</b> là mặc định tốt: đọc cache, miss thì đọc DB rồi ghi vào cache. Khi update, ghi DB trước, <i>xóa</i> key sau. Vẫn còn race nhỏ, nên luôn giữ TTL làm lưới an toàn.','<b>Nhiều key hết hạn cùng lúc</b> cũng gây stampede. Thêm jitter ngẫu nhiên, ví dụ ±10%, vào TTL.','<b>Cache không được là thứ giữ cho DB sống.</b> Nếu Redis restart mà DB sập theo, bạn cần rate limit hoặc warm-up.'],
  file: 'MenuService.cs (.NET 9 HybridCache)',
  code: `public class MenuService(HybridCache cache, MenuRepository repo)
{
    static readonly HybridCacheEntryOptions Opt = new()
    {
        Expiration           = TimeSpan.FromMinutes(20), // Redis (L2)
        LocalCacheExpiration = TimeSpan.FromMinutes(1)   // memory (L1)
    };

    // Các request đồng thời cùng key trong một process chỉ gọi factory một lần
    public ValueTask<Dish?> GetAsync(int id, CancellationToken ct) =>
        cache.GetOrCreateAsync(
            $"dish:{id}",
            async token => await repo.FindAsync(id, token),
            Opt, cancellationToken: ct);

    public async Task UpdateAsync(Dish dish, CancellationToken ct)
    {
        await repo.SaveAsync(dish, ct);              // 1. DB trước
        await cache.RemoveAsync($"dish:{dish.Id}", ct); // 2. xóa cache sau
        // L1 ở các instance khác có thể còn cũ tối đa 1 phút
    }
}`,
  quiz: [{q:'Trang chủ cache một key, TTL 60 giây, 5.000 rps. Cứ mỗi phút CPU của DB lại vọt lên 100% trong vài giây. Sửa gì trước?',a:['Tăng TTL lên 10 phút','Thêm single-flight để chỉ một request rebuild key','Thêm read replica'],c:1,e:'Đây là stampede đúng lúc key hết hạn. Tăng TTL chỉ làm nó ít xảy ra hơn, mỗi lần vẫn nặng như cũ. Single-flight giảm hàng nghìn query xuống còn một query, hoặc một query mỗi instance.'}]
},
{
  title: 'Dây kẹp order', tech: 'Message queue và backpressure',
  hook: 'Giờ cao điểm chỉ kéo dài ba mươi phút. Thuê thêm bếp cho cả ngày thì lỗ.',
  story: `
<p>Trưa thứ Sáu, tòa nhà văn phòng đối diện bắt đầu đặt phở mang về. Suốt ba mươi phút, mỗi phút có ba mươi đơn, trong khi bếp làm được mười hai.</p>
<p>Lúc này nhân viên nhận đơn phải đứng ở cửa bếp chờ xong bát phở mới quay ra nhận khách tiếp. Bếp nghẽn thì quầy cũng nghẽn. Điện thoại reo không ai bắt.</p>
<p>Khoa căng một sợi dây giữa quầy và bếp, đưa cho mỗi người một nắm kẹp gỗ. “Nhận đơn xong thì kẹp lên dây rồi quay ra ngay. Bếp rảnh tay thì tự lấy tờ tiếp theo.”</p>
<p>Quầy nhẹ hẳn. Khách được báo: “Đơn số 214, khoảng hai mươi lăm phút nữa xong.” Không ai phải đứng chờ người khác.</p>
<p>Nhưng đến một giờ chiều, dây trĩu xuống với hơn năm trăm tờ. Đơn cuối cùng phải chờ gần bốn mươi lăm phút. Khách nhận phở nguội rồi nổi cáu.</p>
<p>“Cái dây không làm bếp nhanh hơn,” Khoa thừa nhận. “Nó chỉ cho mình vay thời gian. Vay quá nhiều thì không trả nổi.” Cậu buộc một nút đỏ trên dây: kẹp đến đây thì ngừng nhận đơn, và nói thẳng với khách ngay từ đầu.</p>`,
  simTitle: 'Một giờ trưa thứ Sáu, có và không có sợi dây',
  map: [['Sợi dây kẹp order','Message queue'],['Nhân viên quầy','Producer'],['Bếp lấy tờ tiếp theo','Consumer'],['Số tờ trên dây','Queue depth / consumer lag'],['Nút đỏ trên dây','Bounded queue, backpressure'],['Đơn ghi sai, làm mãi không được','Poison message, đưa sang dead-letter queue']],
  points: ['<b>Queue san phẳng đỉnh tải,</b> nó không tăng throughput. Nếu tải <i>trung bình</i> vượt công suất consumer, queue dài mãi.','<b>Theo dõi tuổi của message cũ nhất,</b> không chỉ số lượng. “500 message” không nói lên gì, “chờ 40 phút” thì có. Đây cũng là tín hiệu autoscale consumer tốt.','<b>RabbitMQ hay Kafka?</b> RabbitMQ hợp với task queue, routing, retry từng message. Kafka là log: giữ lại dữ liệu, replay được, nhiều nhóm đọc độc lập, thứ tự đảm bảo trong từng partition.','<b>Cái giá:</b> client không có kết quả ngay (trả 202 rồi polling hoặc webhook), khó debug hơn, và message có thể đến hai lần. Đó là chuyện của chương sau.'],
  file: 'OrderIntake.cs',
  code: `// In-process queue: hợp khi mất vài đơn lúc crash là chấp nhận được.
// Cần bền vững thì thay bằng RabbitMQ/Kafka, tư duy backpressure giữ nguyên.
builder.Services.AddSingleton(Channel.CreateBounded<Order>(
    new BoundedChannelOptions(500) { FullMode = BoundedChannelFullMode.Wait }));
builder.Services.AddHostedService<Kitchen>();

app.MapPost("/orders", (Order order, Channel<Order> line) =>
    line.Writer.TryWrite(order)
        ? Results.Accepted($"/orders/{order.Id}")
        : Results.StatusCode(StatusCodes.Status503ServiceUnavailable)); // dây đầy: từ chối sớm

class Kitchen(Channel<Order> line, ICook cook, ILogger<Kitchen> log) : BackgroundService
{
    protected override Task ExecuteAsync(CancellationToken ct) =>
        Parallel.ForEachAsync(line.Reader.ReadAllAsync(ct),
            new ParallelOptions { MaxDegreeOfParallelism = 3, CancellationToken = ct },
            async (order, token) =>
            {
                try { await cook.MakeAsync(order, token); }
                catch (Exception ex) when (ex is not OperationCanceledException)
                { log.LogError(ex, "Đơn {Id} hỏng", order.Id); /* thực tế: đẩy vào dead-letter */ }
            });
}`,
  quiz: [{q:'Consumer lag của Kafka tăng đều cả ngày lẫn đêm suốt một tuần. Cách xử lý nào đúng bản chất?',a:['Tăng retention để không mất message','Tăng throughput phía consumer: tối ưu xử lý, thêm partition và consumer','Tăng batch size của producer'],c:1,e:'Lag tăng cả lúc thấp điểm nghĩa là tải trung bình đã vượt công suất tiêu thụ. Queue không cứu được trường hợp này. Nhớ rằng số consumer có ích trong một group không vượt quá số partition.'}]
},
{
  title: 'Trả tiền hai lần', tech: 'Retry và idempotency',
  hook: 'Khách bấm trả tiền, mạng rớt, khách bấm lại. Ai cũng làm đúng, mà tiền vẫn mất hai lần.',
  story: `
<p>Quán có app đặt món. Tối thứ Bảy, một khách quen gọi điện, giọng rất lịch sự và rất lạnh: “Tôi ăn một bát, sao trừ tôi hai lần tiền?”</p>
<p>Khoa lần lại từng bước. Khách bấm <i>Thanh toán</i>. Quán nhận được, trừ năm mươi nghìn. Lời báo “xong rồi” gửi về thì mất sóng giữa đường. App chờ mãi không thấy trả lời nên tự gửi lại. Quán thấy một yêu cầu trừ tiền, và lại trừ.</p>
<p>“Thế cấm app gửi lại,” cô Mây nói.</p>
<p>“Thì hôm nào mất sóng ở chiều <i>đi</i>, khách tưởng trả rồi mà mình chẳng nhận được đồng nào. Đứng ở phía khách, hai trường hợp đó trông giống hệt nhau: chỉ thấy im lặng.”</p>
<p>Cô Mây nghĩ một lúc rồi lấy ra cuống vé gửi xe. “Ngày xưa gửi xe, mỗi vé một số. Đưa vé 57 hai lần thì cũng chỉ lấy được một cái xe.”</p>
<p>Khoa nhìn cô, rồi bật cười. Cậu mất ba năm đi làm mới hiểu điều đó. Từ hôm sau, mỗi lần khách mở màn hình thanh toán, app phát một số vé. Gửi lại bao nhiêu lần cũng vẫn số ấy. Quán thấy số quen thì không trừ nữa, chỉ đọc lại câu trả lời lần trước.</p>`,
  simTitle: 'Làm rớt mạng ở hai chiều khác nhau',
  map: [['App tự gửi lại','Retry sau timeout'],['Chỉ thấy im lặng','Không phân biệt được request mất hay response mất'],['Số vé','Idempotency key'],['Đọc lại câu trả lời cũ','Trả response đã lưu'],['Sổ ghi số vé','Bảng có unique constraint']],
  points: ['<b>Exactly-once delivery qua mạng không đảm bảo được.</b> Cách làm thực tế: at-least-once delivery cộng xử lý idempotent, kết quả <i>như thể</i> đúng một lần.','<b>Key do client sinh,</b> một key cho một ý định của người dùng, và giữ nguyên qua mọi lần retry. Sinh key ở server hoặc sinh mới mỗi lần retry thì vô dụng.','<b>Ghi key và ghi nghiệp vụ trong cùng một transaction.</b> Tách ra thì crash ở giữa sẽ tái tạo đúng bug ban đầu. Khi gọi payment gateway bên ngoài, truyền tiếp key đó sang họ.','<b>Retry phải có exponential backoff và jitter.</b> Nếu không, hàng nghìn client sẽ cùng đập lại vào server vừa hồi phục.'],
  file: 'PaymentService.cs (Dapper + SQL Server)',
  code: `public async Task<Receipt> PayAsync(string key, Payment p, CancellationToken ct)
{
    await using var db = new SqlConnection(_cs);
    await db.OpenAsync(ct);
    await using var tx = (SqlTransaction)await db.BeginTransactionAsync(ct);
    try
    {
        // PRIMARY KEY (CustomerId, IdemKey) là trọng tài, kể cả khi hai retry đến cùng lúc
        await db.ExecuteAsync(
            "INSERT dbo.PaymentRequest (CustomerId, IdemKey) VALUES (@CustomerId, @key)",
            new { p.CustomerId, key }, tx);

        var receipt = await ChargeAsync(db, tx, p);   // trừ số dư, ghi sổ cái

        await db.ExecuteAsync(
            "UPDATE dbo.PaymentRequest SET ResponseJson = @json WHERE CustomerId = @CustomerId AND IdemKey = @key",
            new { json = JsonSerializer.Serialize(receipt), p.CustomerId, key }, tx);

        await tx.CommitAsync(ct);
        return receipt;
    }
    catch (SqlException ex) when (ex.Number == 2627)  // trùng key: đã xử lý rồi
    {
        await tx.RollbackAsync(ct);
        var json = await db.QuerySingleAsync<string>(
            "SELECT ResponseJson FROM dbo.PaymentRequest WHERE CustomerId = @CustomerId AND IdemKey = @key",
            new { p.CustomerId, key });
        return JsonSerializer.Deserialize<Receipt>(json)!;
    }
}`,
  quiz: [{q:'Thao tác nào đã idempotent sẵn, gọi lại an toàn?',a:['UPDATE account SET balance = balance - 50 WHERE id = 7','UPDATE orders SET status = \'PAID\' WHERE id = 7','INSERT INTO logs (msg) VALUES (\'paid\')'],c:1,e:'Gán một giá trị tuyệt đối thì chạy bao nhiêu lần cũng ra cùng trạng thái. Phép trừ tương đối và INSERT không có unique key đều cộng dồn. Trong data pipeline cũng vậy: overwrite partition hoặc MERGE an toàn hơn append.'}]
},
{
  title: 'Sổ gốc và sổ chép', tech: 'Replication, consistency và CAP',
  hook: 'Hai quầy, hai giá tiền, một khách đứng giữa.',
  story: `
<p>Mọi thứ của quán nằm trong một cuốn sổ: giá món, khách nợ, đơn đặt trước. Ai cũng phải chạy tới chỗ cô Mây để tra. Chín trong mười lần chỉ để xem, không phải để ghi.</p>
<p>Khoa cho chép hai bản, đặt ở quầy trong và quầy ngoài. Muốn sửa thì chỉ sửa vào sổ gốc của cô Mây, rồi có người chạy đi chép sang hai cuốn kia.</p>
<p>Sáng Chủ nhật, cô Mây tăng giá phở từ bốn mươi lên bốn mươi lăm nghìn. Vừa đặt bút xuống, cô quay sang quầy ngoài hỏi thử. “Bốn mươi ạ.”</p>
<p>“Tôi vừa sửa xong mà!” Người chép sổ còn đang đi giữa đường.</p>
<p>“Khách xem giá cũ vài giây thì không sao,” Khoa giải thích, “nhưng người vừa sửa mà không thấy thay đổi của mình thì tưởng là hỏng. Ai vừa ghi thì cho người đó xem sổ gốc.”</p>
<p>Rồi trời mưa to, đường ra quầy ngoài ngập, không ai chạy qua được. Cô Mây muốn sửa giá tiếp. Khoa phải hỏi một câu không có đáp án đẹp: “Cô muốn hai quầy <i>luôn khớp nhau</i>, thì giờ không được sửa gì cả. Hay cô muốn <i>vẫn bán được</i>, thì chấp nhận quầy ngoài nói giá cũ?”</p>`,
  simTitle: 'Sửa giá, hỏi giá, rồi làm ngập đường',
  map: [['Sổ gốc','Leader / primary'],['Sổ chép','Follower / read replica'],['Người chép còn đang đi','Replication lag'],['Ai vừa ghi thì xem sổ gốc','Read-your-writes consistency'],['Đường ngập','Network partition'],['Không cho sửa hay chấp nhận giá cũ','CP hay AP trong định lý CAP']],
  points: ['<b>Async replication:</b> ghi nhanh, nhưng leader chết có thể mất vài giây dữ liệu cuối. <b>Sync:</b> không mất, nhưng ghi chậm theo replica chậm nhất. Phổ biến là semi-sync: chờ một replica.','<b>CAP chỉ buộc chọn khi có partition.</b> Lúc mạng bình thường, đánh đổi thật là latency với consistency (PACELC).','<b>Chọn theo từng loại dữ liệu:</b> số dư và tồn kho cần đọc từ leader. Mô tả món ăn, lượt thích đọc replica là ổn.','<b>Replica giúp scale đọc, không scale ghi.</b> Mọi node vẫn phải thực hiện toàn bộ lượt ghi.'],
  file: 'DbRouter.cs (SQL Server Always On)',
  code: `// Always On: ApplicationIntent=ReadOnly được listener chuyển sang secondary,
// khi đã cấu hình read-only routing
public class DbRouter(IConfiguration cfg, IHttpContextAccessor http)
{
    const string Cookie = "last_write";
    static readonly TimeSpan Sticky = TimeSpan.FromSeconds(5); // lớn hơn lag p99 đo được

    public SqlConnection ForWrite()
    {
        http.HttpContext!.Items[Cookie] = true;      // đọc lại ngay trong request này
        http.HttpContext!.Response.Cookies.Append(Cookie,
            DateTimeOffset.UtcNow.ToUnixTimeSeconds().ToString(),
            new CookieOptions { HttpOnly = true, Secure = true, MaxAge = Sticky });
        return new SqlConnection(cfg.GetConnectionString("Primary"));
    }

    // Vừa ghi xong thì đọc primary, còn lại đọc replica
    public SqlConnection ForRead()
    {
        var ctx = http.HttpContext!;
        bool justWrote = ctx.Items.ContainsKey(Cookie) || ctx.Request.Cookies.ContainsKey(Cookie);
        return new SqlConnection(cfg.GetConnectionString(justWrote ? "Primary" : "ReadOnly"));
    }
}`,
  quiz: [{q:'User đổi avatar, trang reload vẫn thấy ảnh cũ, F5 lần nữa thì thấy ảnh mới. Cách sửa hợp lý nhất?',a:['Chuyển toàn bộ sang sync replication','Đọc profile của chính user đó từ leader trong vài giây sau khi ghi','Bỏ read replica'],c:1,e:'Chỉ người vừa ghi cần thấy ngay. Read-your-writes giải quyết đúng chỗ đó mà không bắt mọi lượt ghi trong hệ thống phải chậm lại.'}]
},
{
  title: 'Chia sổ khách quen', tech: 'Sharding và consistent hashing',
  hook: 'Mở thêm một ngăn tủ mà phải xếp lại cả nghìn hồ sơ.',
  story: `
<p>Phở Mây giờ có mười hai cơ sở và chương trình tích điểm. Cuốn sổ khách quen dày đến mức không nhấc nổi. Chép thêm bản cũng vô ích, vì bản nào cũng dày y như thế, và mỗi lượt tích điểm vẫn phải ghi vào tất cả.</p>
<p>“Lần này phải <i>xé</i> sổ,” Khoa nói. Cậu đặt bốn ngăn tủ, lấy số khách chia cho bốn, dư bao nhiêu thì vào ngăn đó. Tra cứu tức thì.</p>
<p>Hai tháng sau bốn ngăn đầy, Khoa mua ngăn thứ năm. Giờ phải chia cho năm. Khách số 10 trước ở ngăn 2, giờ về ngăn 0. Khách số 11 từ ngăn 3 sang ngăn 1. Cậu tính ra bốn phần năm số hồ sơ phải chuyển chỗ. Cả đêm đó, quán không tra được điểm của ai.</p>
<p>Cô Mây mang cho cậu bát phở khuya, nhìn đống giấy. “Sao không làm như chia bàn cho nhân viên? Bàn xếp vòng tròn, mỗi đứa trông từ chỗ nó đứng đến đứa kế tiếp. Thêm một đứa thì chỉ đứa đứng cạnh nhường bớt bàn.”</p>
<p>Khoa đặt đũa xuống. Đó là consistent hashing, và cô cậu vừa mô tả nó bằng một câu.</p>`,
  simTitle: 'Thêm một ngăn tủ và đếm hồ sơ phải chuyển',
  map: [['Ngăn tủ','Shard / partition'],['Số khách','Partition key'],['Chia lấy dư','hash(key) % N'],['Đứng quanh vòng tròn','Consistent hash ring'],['Một người đứng nhiều vị trí','Virtual nodes'],['Khách VIP ngày nào cũng tra','Hot key']],
  points: ['<b>Sharding là lựa chọn cuối.</b> Thử index, cache, replica, archive dữ liệu cũ và máy to hơn trước. Sau khi shard, JOIN và transaction xuyên shard đều đắt.','<b>Chọn partition key theo query phổ biến nhất.</b> Key cần phân tán đều và có mặt trong gần hết câu WHERE. Shard theo ngày thì toàn bộ lượt ghi hôm nay dồn vào một shard.','<b>Consistent hashing</b> chỉ chuyển khoảng 1/(N+1) số key khi thêm node. Cách khác cũng phổ biến: chia sẵn nhiều partition cố định, như 16.384 slot của Redis Cluster, rồi chỉ di chuyển cả slot.','<b>Hash đều không cứu được hot key.</b> Một key quá nóng phải được cache riêng hoặc tách thành nhiều key con.'],
  file: 'HashRing.cs (System.IO.Hashing)',
  code: `public sealed class HashRing
{
    readonly uint[] _points;
    readonly string[] _owners;

    public HashRing(IEnumerable<string> nodes, int vnodes = 100)
    {
        var ring = nodes
            .SelectMany(n => Enumerable.Range(0, vnodes)
                .Select(i => (Point: Hash($"{n}#{i}"), Node: n)))
            .OrderBy(x => x.Point).ToArray();
        if (ring.Length == 0) throw new ArgumentException("Cần ít nhất một node");
        _points = ring.Select(x => x.Point).ToArray();
        _owners = ring.Select(x => x.Node).ToArray();
    }

    public string GetNode(string key)          // O(log(N × vnodes))
    {
        int i = Array.BinarySearch(_points, Hash(key));
        if (i < 0) i = ~i;                     // điểm kế tiếp theo chiều kim đồng hồ
        return _owners[i % _owners.Length];    // qua đỉnh thì quay về đầu vòng
    }

    static uint Hash(string s) => XxHash32.HashToUInt32(Encoding.UTF8.GetBytes(s));
}`,
  quiz: [{q:'Bảng orders của hệ thống SaaS được shard. Hầu hết query lọc theo tenant_id, và có một tenant chiếm 40% dữ liệu. Chọn gì?',a:['Shard theo order_date','Shard theo tenant_id, riêng tenant lớn chia tiếp theo (tenant_id, hash(order_id))','Shard theo order_id cho thật đều'],c:1,e:'order_id rất đều nhưng mỗi query theo tenant phải hỏi mọi shard. order_date tạo hot shard cho lượt ghi. tenant_id giữ query trong một shard, còn tenant ngoại cỡ thì tách riêng.'}]
},
{
  title: 'Lò bánh phở ngừng nghe máy', tech: 'Timeout, bulkhead và circuit breaker',
  hook: 'Lò bánh phở hỏng. Vậy tại sao cơm rang cũng không bán được?',
  story: `
<p>Quán có thêm cơm rang. Bánh phở thì lấy từ lò của anh Tuấn, cứ có đơn là nhân viên gọi điện hỏi hàng.</p>
<p>Trưa thứ Tư, lò anh Tuấn cháy cầu dao. Điện thoại vẫn đổ chuông nhưng không ai nhấc máy. Nhân viên kiên nhẫn áp ống nghe vào tai. Mười giây. Hai mươi giây. Có khách mới gọi phở, một nhân viên khác lại nhấc máy, lại chờ.</p>
<p>Mười phút sau, cả hai mươi nhân viên đều đang cầm điện thoại. Một vị khách chỉ muốn ăn cơm rang, món chẳng liên quan gì đến bánh phở, đứng vẫy tay mà không ai đến.</p>
<p>“Lò của anh Tuấn hỏng,” cô Mây kêu lên, “sao quán <i>mình</i> lại chết?”</p>
<p>“Vì mình chờ,” Khoa đáp. “Người ta chết hẳn thì mình biết ngay. Người ta im lặng thì mình chết theo.”</p>
<p>Cậu đặt ba quy định. Chờ tối đa hai giây rồi cúp máy. Không bao giờ có quá mười người cùng gọi lò. Và nếu gọi hỏng năm lần liền, treo biển <i>Tạm hết phở</i>, mười giây sau mới cử <b>một</b> người gọi thử. Gọi được thì gỡ biển.</p>
<p>Chiều hôm đó lò lại hỏng. Lần này, khách ăn cơm rang không hề hay biết.</p>`,
  simTitle: 'Tắt lò bánh phở và xem cơm rang có sống không',
  map: [['Nhân viên','Thread / connection trong pool'],['Lò anh Tuấn','Downstream service'],['Chờ tối đa hai giây','Timeout'],['Tối đa mười người gọi lò','Bulkhead / concurrency limit'],['Biển Tạm hết phở','Circuit breaker ở trạng thái open'],['Cử một người gọi thử','Half-open']],
  points: ['<b>Chậm nguy hiểm hơn chết.</b> Lỗi ngay thì giải phóng tài nguyên ngay. Chờ thì giữ thread, connection, memory cho đến khi cạn. Đó là cascading failure.','<b>HttpClient mặc định timeout 100 giây.</b> Hãy đặt timeout theo p99 của downstream, và timeout của tầng gọi phải dài hơn tầng bị gọi.','<b>Retry ở mỗi tầng sẽ nhân lên.</b> Ba tầng, mỗi tầng thử 3 lần, thành 27 lượt gọi vào service đang hấp hối. Chỉ retry ở một tầng.','<b>Open thì trả gì?</b> Dữ liệu cache cũ, giá trị mặc định, ẩn tính năng đó, hoặc báo lỗi rõ ràng. Đây là quyết định sản phẩm, nên hỏi trước khi sự cố xảy ra.'],
  file: 'Program.cs (Microsoft.Extensions.Http.Resilience)',
  code: `builder.Services
    .AddHttpClient<NoodleSupplier>(c => c.BaseAddress = new Uri("https://supplier.internal"))
    .AddResilienceHandler("supplier", pipe =>
    {
        // Strategy thêm trước nằm ngoài cùng
        pipe.AddConcurrencyLimiter(permitLimit: 10);              // bulkhead

        pipe.AddCircuitBreaker(new HttpCircuitBreakerStrategyOptions
        {
            FailureRatio      = 0.5,                              // 50% lỗi
            MinimumThroughput = 10,                               // trên ít nhất 10 lượt gọi
            SamplingDuration  = TimeSpan.FromSeconds(30),
            BreakDuration     = TimeSpan.FromSeconds(10)          // rồi mới half-open
        });

        pipe.AddTimeout(TimeSpan.FromSeconds(2));                 // mỗi lượt gọi
    });

// Nơi gọi: fallback khi breaker đang mở
try { return await supplier.CheckStockAsync(ct); }
catch (BrokenCircuitException) { return StockStatus.TemporarilyUnavailable; }`,
  quiz: [{q:'Service có 200 thread đồng bộ, nhận 100 rps, mọi request đều gọi một downstream bị treo. Timeout 30 giây. Bao lâu thì cạn thread?',a:['Khoảng 2 giây','Khoảng 30 giây','Không cạn, vì đã có timeout'],c:0,e:'Mỗi giây có 100 thread bị giữ lại và chưa thread nào được trả trước giây thứ 30. 200/100 = 2 giây. Theo Little’s Law, timeout cần dưới 2 giây mới giữ được pool, và circuit breaker giúp không phải chờ lần nào nữa.'}]
},
{
  title: 'Cuốn sổ của kế toán', tech: 'OLTP, OLAP và CDC',
  hook: 'Một câu hỏi về doanh thu làm cả quán đứng hình.',
  story: `
<p>Cuối quý, chị Thu kế toán hỏi một câu đơn giản: “Doanh thu từng cơ sở theo từng tháng trong ba năm qua là bao nhiêu?”</p>
<p>Khoa chạy thẳng câu hỏi đó vào sổ bán hàng, đúng mười hai giờ trưa. Hệ thống phải lật từng tờ hóa đơn trong mười triệu tờ, đọc cả tên khách, địa chỉ, ghi chú <i>không hành</i>, chỉ để lấy ra ba con số mỗi tờ. Mười hai cơ sở cùng đứng hình.</p>
<p>“Sổ này xếp theo <i>từng đơn</i>,” Khoa giải thích sau khi hủy câu lệnh. “Muốn tìm đơn 214 thì rất nhanh. Còn chị Thu cần <i>một cột</i> của tất cả các đơn. Phải có cuốn sổ khác, xếp theo cột.”</p>
<p>“Thế mỗi lần bán lại ghi hai cuốn à?” Hiền hỏi. “Lỡ ghi cuốn này xong, quên cuốn kia?”</p>
<p>“Không ghi hai nơi. Sổ gốc vốn đã có nhật ký mọi thay đổi. Mình cho người ngồi đọc nhật ký đó, chép dần sang sổ của chị Thu. Người bán không phải làm gì thêm.”</p>
<p>Tối ấy, chị Thu nhận báo cáo sau hai giây, trong lúc quán vẫn bán đều. Cô Mây nhìn bảng số rồi nhìn Khoa. “Thế ra cơ sở Cầu Giấy bán cơm rang nhiều hơn phở?”</p>
<p>Khoa mỉm cười. Đó là câu hỏi đầu tiên trong mười hai năm mà quán trả lời được bằng dữ liệu. Chuyện của cậu ở đây, có lẽ, mới chỉ bắt đầu.</p>`,
  simTitle: 'Cùng một dữ liệu, hai cách xếp sổ',
  map: [['Sổ bán hàng xếp theo đơn','OLTP, row store (SQL Server, Oracle)'],['Sổ chị Thu xếp theo cột','OLAP, column store (BigQuery, Snowflake, Parquet)'],['Nhật ký thay đổi','Transaction log / WAL'],['Người ngồi đọc nhật ký','CDC (Debezium)'],['Ghi cuốn này, quên cuốn kia','Dual-write problem']],
  points: ['<b>Row store</b> nhanh khi lấy trọn vài dòng. <b>Column store</b> nhanh khi quét nhiều dòng nhưng ít cột, và nén tốt hơn vì các giá trị cùng cột giống nhau.','<b>Đừng ghi DB rồi publish event trong hai bước rời nhau.</b> Dùng CDC đọc log, hoặc outbox: ghi event vào một bảng trong cùng transaction rồi relay đi.','<b>CDC là at-least-once.</b> Phía nhận phải dedupe theo LSN và MERGE, đúng bài học số vé ở chương 5.','<b>Batch hay streaming?</b> Báo cáo ngày thì batch với Airflow rẻ và dễ vận hành hơn. Chỉ streaming khi có người thật sự hành động dựa trên số liệu trong vài phút.','<b>Cùng luồng CDC này nuôi được RAG:</b> tài liệu đổi thì chỉ chunk và embed lại đúng phần đó.'],
  file: 'merge_orders.sql (Snowflake)',
  code: `-- Chạy lại cùng batch bao nhiêu lần cũng ra cùng kết quả
MERGE INTO dw.orders AS t
USING (
    SELECT order_id, branch_id, ordered_at, amount, op, lsn
    FROM   staging.orders_cdc
    WHERE  batch_id = :batch_id
    QUALIFY ROW_NUMBER() OVER (PARTITION BY order_id ORDER BY lsn DESC) = 1  -- bản mới nhất
) AS s
ON t.order_id = s.order_id
WHEN MATCHED AND s.lsn > t.lsn THEN UPDATE SET      -- bỏ qua event đến muộn
    branch_id = s.branch_id, ordered_at = s.ordered_at, amount = s.amount,
    is_deleted = (s.op = 'd'), lsn = s.lsn
WHEN NOT MATCHED THEN INSERT
    (order_id, branch_id, ordered_at, amount, is_deleted, lsn)
    VALUES (s.order_id, s.branch_id, s.ordered_at, s.amount, s.op = 'd', s.lsn);

-- Câu hỏi của chị Thu: chỉ đọc 4 cột
SELECT branch_id, DATE_TRUNC('month', ordered_at) AS month, SUM(amount) AS revenue
FROM   dw.orders
WHERE  NOT is_deleted
GROUP  BY 1, 2;`,
  quiz: [{q:'Code hiện tại: SaveChanges() vào SQL Server, rồi Publish() lên Kafka. Thỉnh thoảng warehouse thiếu đơn. Sửa thế nào?',a:['Đảo thứ tự: publish trước, lưu DB sau','Bọc Publish() trong try/catch và retry 3 lần','Dùng outbox table hoặc CDC từ transaction log'],c:2,e:'Process có thể chết giữa hai lệnh, và retry trong memory chết theo nó. Đảo thứ tự thì lại sinh ra đơn ma. Outbox và CDC chỉ có một lần ghi atomic duy nhất, phần phát đi luôn làm lại được từ log.'}]
}
];
