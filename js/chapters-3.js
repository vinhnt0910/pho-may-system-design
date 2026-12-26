// Phần 3: giữ cho quán luôn mở (chương 16 đến 18) và bài tự thiết kế (chương 19)
CHAPTERS.push(
{
  title: 'Hai người cùng giữ sổ gốc', tech: 'Failover, quorum và split-brain',
  hook: 'Người giữ sổ mất sóng. Có người lên thay. Rồi người cũ quay lại, và vẫn tưởng mình là chủ.',
  story: `
<p>Cô Mây về quê ăn giỗ, mang theo cuốn sổ gốc. Quán vẫn chạy, ai cần sửa gì thì gọi cho cô.</p>
<p>Chín giờ sáng, điện thoại cô mất sóng. Một phút, năm phút. Đơn đặt tiệc phải ghi, giá thịt phải đổi. Hiền sốt ruột quá, cầm cuốn sổ chép ở quầy ngoài lên: “Thôi, từ giờ em giữ sổ gốc!”</p>
<p>Mọi thứ lại chạy. Hiền nhận tiệc bốn mươi người vào tối thứ Bảy.</p>
<p>Ở quê, cô Mây không hề biết mình mất sóng. Anh họ ngồi cạnh nhờ đặt tiệc ba mươi người, cũng tối thứ Bảy. Cô ghi vào sổ của mình.</p>
<p>Chiều về, hai cuốn sổ gốc đặt cạnh nhau. Bảy mươi khách, bốn mươi cái ghế.</p>
<p>“Đứng từ quầy ngoài,” Khoa nói, “không cách nào biết cô <i>mất sóng</i> hay cô <i>gặp chuyện</i>. Trông giống hệt nhau. Nên đừng để một người tự quyết.”</p>
<p>Từ đó có ba người giữ sổ. Muốn lên thay phải được <b>hai trong ba</b> đồng ý, và ai không gọi được cho đa số thì tự gấp sổ lại. Mỗi lần đổi người, số nhiệm kỳ tăng thêm một, đóng ngay trên con dấu. Tờ nào mang dấu nhiệm kỳ cũ thì bếp không nhận, dù là chữ cô Mây.</p>
<p>Cô cầm con dấu mới, gật gù: “Kể cả tôi cũng phải theo à? Được. Thế mới là quán, chứ không phải nhà tôi.”</p>`,
  simTitle: 'Cắt đường dây và xem có mấy người giữ sổ',
  map: [['Người giữ sổ gốc','Leader / primary'],['Mất sóng hay gặp chuyện?','Không phân biệt được node chết với mạng đứt'],['Hai cuốn sổ gốc','Split-brain'],['Hai trong ba đồng ý','Quorum (đa số)'],['Số nhiệm kỳ','Term / epoch'],['Bếp không nhận dấu cũ','Fencing token']],
  points: ['<b>Số node nên lẻ.</b> 3 node chịu được 1 node chết, 5 node chịu được 2. Thêm node thứ tư không chịu thêm được node chết nào.','<b>Phát hiện nhanh hay chắc?</b> Timeout ngắn thì failover nhanh nhưng dễ báo nhầm khi mạng chập chờn. Timeout dài thì downtime dài hơn.','<b>RTO và RPO:</b> mất bao lâu để chạy lại, và chấp nhận mất bao nhiêu dữ liệu. Hỏi business hai con số này trước khi chọn giải pháp.','<b>Lock có hạn vẫn cần fencing.</b> Process giữ lock có thể dừng lâu vì GC rồi tỉnh dậy và ghi tiếp. Nơi lưu dữ liệu phải tự từ chối token cũ.','<b>Đừng tự viết consensus.</b> Dùng Always On, Patroni, etcd. Việc của bạn là diễn tập failover định kỳ, trước khi sự cố bắt bạn diễn thật.'],
  file: 'LeaseStore.cs (fencing bằng epoch, SQL Server)',
  code: `// Đảm bảo job nền chỉ có một instance ghi được, kể cả khi instance cũ tỉnh dậy muộn
public class LeaseStore(string cs)
{
    /// <summary>Trả về epoch mới nếu giành được, null nếu người khác đang giữ.</summary>
    public async Task<long?> TryAcquireAsync(string name, string me)
    {
        await using var db = new SqlConnection(cs);
        return await db.QuerySingleOrDefaultAsync<long?>("""
            UPDATE dbo.Lease
            SET    Owner = @me, Epoch = Epoch + 1,
                   ExpiresAt = DATEADD(SECOND, 15, SYSUTCDATETIME())
            OUTPUT inserted.Epoch
            WHERE  Name = @name AND ExpiresAt < SYSUTCDATETIME()
            """, new { name, me });
    }

    /// <summary>Gọi mỗi 5 giây. Trả về false thì phải dừng việc ngay.</summary>
    public async Task<bool> RenewAsync(string name, long epoch)
    {
        await using var db = new SqlConnection(cs);
        return await db.ExecuteAsync("""
            UPDATE dbo.Lease SET ExpiresAt = DATEADD(SECOND, 15, SYSUTCDATETIME())
            WHERE  Name = @name AND Epoch = @epoch AND ExpiresAt >= SYSUTCDATETIME()
            """, new { name, epoch }) == 1;
    }

    /// <summary>Chốt chặn cuối: dòng dữ liệu từ chối epoch cũ, dù người ghi vẫn tưởng mình là leader.</summary>
    public async Task<bool> SetPriceAsync(int dishId, decimal price, long epoch)
    {
        await using var db = new SqlConnection(cs);
        return await db.ExecuteAsync("""
            UPDATE dbo.Dish SET Price = @price, Epoch = @epoch
            WHERE  Id = @dishId AND Epoch <= @epoch
            """, new { dishId, price, epoch }) == 1;
    }
}`
},
{
  title: 'Vị khách đặt một nghìn bát', tech: 'Rate limiting và load shedding',
  hook: 'Một người gọi liên tục, và mọi người khác không gọi được món.',
  story: `
<p>Quán mở đặt bàn cuối tuần qua app. Đúng chín giờ, chuông báo đơn reo không ngừng. Hai phút sau, cả app đơ.</p>
<p>Vy mở nhật ký. Một tài khoản duy nhất, mỗi giây bấm đặt bàn mười lần. Một con bot giữ chỗ để bán lại. Tám trăm khách thật nhìn vòng tròn xoay.</p>
<p>“Chặn nó đi!” Hiền nói. Vy đặt luật: cả quán chỉ nhận sáu mươi lượt mỗi phút. Con bot dùng hết sáu mươi lượt trong sáu giây. Khách thật còn khổ hơn trước.</p>
<p>“Phải đếm riêng từng người,” Vy sửa, đếm theo địa chỉ mạng. Bot im. Nhưng tòa nhà văn phòng đối diện gọi sang: cả ba trăm người dùng chung một địa chỉ, và cả ba trăm đều bị chặn.</p>
<p>Lần thứ ba, em đếm theo tài khoản. Bot học khôn: bấm sáu mươi lượt ở giây năm mươi chín, thêm sáu mươi lượt nữa ở giây sáu mươi, ngay khi sổ đếm vừa về không.</p>
<p>Bác Đạt nghe chuyện, đặt lên bàn cái lọ đựng xu trà đá. “Mỗi khách một cái lọ, chứa được mười xu. Cứ một giây tôi thả vào một xu, đầy thì thôi. Gọi một lần mất một xu, hết xu thì đợi.”</p>
<p>Vy nhìn cái lọ rất lâu. Khách bình thường chẳng bao giờ hết xu, lỡ bấm nhanh vài cái cũng không sao. Còn con bot thì mãi mãi chỉ được một lượt mỗi giây.</p>
<p>“Mà nhớ nói với người ta là đợi bao lâu,” bác Đạt thêm. “Im lặng thì ai cũng bấm lại.”</p>`,
  simTitle: 'Chặn con bot mà không chặn khách',
  map: [['Lọ xu của từng khách','Token bucket'],['Lọ chứa được mười xu','Burst (TokenLimit)'],['Mỗi giây thả một xu','Tốc độ nạp (refill rate)'],['Sổ đếm về không mỗi phút','Fixed window'],['Đếm theo tài khoản hay địa chỉ','Partition key'],['Nói rõ phải đợi bao lâu','429 kèm Retry-After']],
  points: ['<b>Chọn key quan trọng hơn chọn thuật toán.</b> Ưu tiên user hoặc API key. Chỉ dùng IP cho người chưa đăng nhập, với giới hạn rộng hơn vì nhiều người dùng chung một IP.','<b>Token bucket</b> là mặc định tốt: cho phép burst nhỏ, giữ tốc độ trung bình. Fixed window đơn giản nhưng lọt gấp đôi ở ranh giới.','<b>Nhiều instance đếm riêng</b> thì giới hạn thật bị nhân lên. Đếm chung ở Redis hoặc gateway, và quyết định trước: khi Redis chết thì cho qua hay chặn?','<b>Rate limit khác load shedding.</b> Rate limit chặn một người dùng quá phần. Load shedding bỏ bớt việc ít quan trọng khi cả hệ thống quá tải, dù không ai làm sai.','<b>Client phải nghe lời:</b> trả 429 kèm Retry-After, và client phải backoff có jitter.'],
  file: 'Program.cs (ASP.NET Core rate limiting)',
  code: `// Đứng sau load balancer thì RemoteIpAddress là IP của load balancer.
// Lấy IP thật từ X-Forwarded-For, và chỉ tin header này khi nó đến từ proxy của mình
builder.Services.Configure<ForwardedHeadersOptions>(o =>
{
    o.ForwardedHeaders = ForwardedHeaders.XForwardedFor;
    o.KnownProxies.Add(IPAddress.Parse("10.0.0.5"));
});

builder.Services.AddRateLimiter(o =>
{
    o.RejectionStatusCode = StatusCodes.Status429TooManyRequests;

    o.AddPolicy("booking", ctx =>
    {
        // Theo tài khoản. Chưa đăng nhập mới dùng IP, và cho rộng hơn vì có thể là cả văn phòng
        var user = ctx.User.FindFirstValue(ClaimTypes.NameIdentifier);
        var key  = user is not null ? $"u:{user}" : $"ip:{ctx.Connection.RemoteIpAddress}";

        return RateLimitPartition.GetTokenBucketLimiter(key, _ => new TokenBucketRateLimiterOptions
        {
            TokenLimit          = user is not null ? 10 : 100,  // cỡ cái lọ
            TokensPerPeriod     = user is not null ? 1 : 20,    // số xu thả vào
            ReplenishmentPeriod = TimeSpan.FromSeconds(1),
            QueueLimit          = 0                             // hết xu thì từ chối ngay
        });
    });

    o.OnRejected = (ctx, _) =>
    {
        if (ctx.Lease.TryGetMetadata(MetadataName.RetryAfter, out var wait))
            ctx.HttpContext.Response.Headers.RetryAfter =
                Math.Ceiling(wait.TotalSeconds).ToString(CultureInfo.InvariantCulture);
        return ValueTask.CompletedTask;
    };
});

// Bộ đếm nằm trong memory của từng instance. Chạy N instance thì giới hạn thật gấp N lần,
// cần chính xác thì đếm chung ở gateway hoặc Redis.
// Thứ tự: UseForwardedHeaders() → UseAuthentication() → UseRateLimiter().
// Đặt sai thì IP là của proxy, hoặc ctx.User luôn trống.`
},
{
  title: 'Tờ phiếu đi theo bát phở', tech: 'Observability: trace, percentile và SLO',
  hook: 'Trung bình bốn phút một bát, rất đẹp. Bàn số bảy đã chờ bốn mươi phút.',
  story: `
<p>Trên tường văn phòng giờ có một màn hình to. Thời gian phục vụ trung bình: bốn phút rưỡi. Màu xanh. Khoa rất tự hào về cái màn hình.</p>
<p>Vị khách bàn bảy đứng dậy, đi thẳng vào văn phòng, nhìn màn hình, rồi nhìn Khoa. “Tôi chờ bốn mươi phút rồi.”</p>
<p>Vy chạy ra đếm. Cứ một trăm khách thì có hai người như thế. Chín mươi tám người còn lại kéo trung bình xuống, và hai người kia biến mất trong một con số màu xanh.</p>
<p>“Hai người thì cũng ít,” Hiền nói.</p>
<p>“Mỗi ngày mình có năm nghìn khách,” cô Mây đáp. “Vậy là một trăm người về nhà kể xấu quán.”</p>
<p>Nhưng chậm ở đâu? Quầy bảo tại bếp, bếp bảo tại lò bánh, lò bánh bảo tại shipper. Ai cũng có sổ riêng, giờ giấc mỗi sổ một kiểu, không ghép lại được.</p>
<p>Vy kẹp vào mỗi đơn một tờ phiếu mang số riêng. Phiếu đi theo bát phở qua từng chặng, ai cầm thì ghi giờ nhận, giờ giao. Tối đến, em rút phiếu của một bát chậm ra xem. Xếp hàng nửa phút, thái thịt một phút… chờ lò bánh <i>ba mươi sáu phút</i>.</p>
<p>Khoa gỡ con số trung bình xuống, thay bằng một câu: <b>99% khách có phở trong mười phút.</b> Bên dưới là số lần được phép trễ trong tháng. Còn nhiều thì cứ thử món mới. Gần hết thì dừng lại mà sửa.</p>
<p>“Và chuông chỉ kêu ban đêm khi sắp tiêu hết chỗ đó,” cô Mây dặn. “Còn không thì để người ta ngủ.”</p>`,
  simTitle: 'Tìm hai vị khách bị con số trung bình giấu đi',
  map: [['Màn hình trên tường','Metrics / dashboard'],['Tờ phiếu mang số riêng','Trace ID'],['Mỗi chặng ghi giờ','Span'],['99% khách trong mười phút','SLO'],['Số lần được phép trễ','Error budget'],['Tốc độ tiêu số lần đó','Burn rate']],
  points: ['<b>Ba loại tín hiệu, ba câu hỏi.</b> Metrics: có vấn đề không? Trace: ở chặng nào? Log: chính xác chuyện gì đã xảy ra? Gắn trace ID vào log để nối chúng lại.','<b>Không lấy trung bình của percentile.</b> p99 của 10 server không phải trung bình 10 con số p99. Hãy gộp histogram rồi mới tính.','<b>Báo động theo triệu chứng,</b> tức điều người dùng cảm thấy, không theo nguyên nhân. CPU 90% mà khách không chậm thì không cần đánh thức ai.','<b>Cẩn thận cardinality.</b> Đừng đưa customer_id vào label của metric, mỗi giá trị là một time series mới. Chỗ của nó là trace và log.','<b>Data pipeline cũng cần SLO:</b> ví dụ “bảng doanh thu hôm qua sẵn sàng trước 7 giờ, 99% số ngày”.'],
  file: 'Telemetry.cs (OpenTelemetry)',
  code: `var serviceName = "pho-may-orders";

builder.Services.AddOpenTelemetry()
    .ConfigureResource(r => r.AddService(serviceName))
    .WithTracing(t => t
        .AddSource(Kitchen.Name)                   // span tự tạo
        .AddAspNetCoreInstrumentation()            // request vào
        .AddHttpClientInstrumentation()            // request ra, tự gửi kèm header traceparent
        .AddOtlpExporter())
    .WithMetrics(m => m
        .AddMeter(Kitchen.Name)
        .AddAspNetCoreInstrumentation()
        .AddView("order.duration", new ExplicitBucketHistogramConfiguration
        {
            // Có một mốc đúng bằng ngưỡng SLO (600 giây) thì đếm mới chính xác
            Boundaries = [60, 120, 300, 600, 1200, 2400]
        })
        .AddOtlpExporter());

public static class Kitchen
{
    public const string Name = "PhoMay.Kitchen";
    static readonly ActivitySource Trace = new(Name);
    static readonly Meter Meter = new(Name);
    static readonly Histogram<double> Duration = Meter.CreateHistogram<double>("order.duration", "s");

    public static async Task CookAsync(int orderId, DateTimeOffset orderedAt, string branch, Func<Task> work)
    {
        using var span = Trace.StartActivity("cook");
        span?.SetTag("order.id", orderId);          // nhiều giá trị: để ở trace
        try { await work(); }
        catch (Exception ex) { span?.SetStatus(ActivityStatusCode.Error, ex.Message); throw; }
        finally
        {
            // Tính từ lúc khách đặt, gồm cả xếp hàng. Chỉ đo work() thì khách chờ
            // 40 phút vẫn hiện thành vài phút, và SLO luôn đẹp
            Duration.Record((DateTimeOffset.UtcNow - orderedAt).TotalSeconds,
                new KeyValuePair<string, object?>("branch", branch)); // ít giá trị: để ở metric
        }
    }
}`
},
{
  title: 'Đêm hội phở', tech: 'Bài tự thiết kế: hệ thống mở bán',
  hook: 'Mười nghìn suất, hai trăm nghìn người, một nút bấm lúc tám giờ tối. Lần này bạn thiết kế.',
  story: `
<p>Thành phố mời Phở Mây làm chủ xị đêm hội phở. Mười nghìn suất, bán qua app, mở lúc tám giờ tối thứ Sáu tuần sau. Ban tổ chức ước chừng hai trăm nghìn người sẽ canh giờ.</p>
<p>Cả nhà ngồi quanh bàn. Cô Mây, bác Đạt, Hiền, chị Thu, Vy. Ai cũng nhìn Khoa theo thói quen.</p>
<p>Khoa lắc đầu, đẩy tờ giấy lau bàn ra giữa, đặt cây bút lên trên. Vẫn loại giấy cậu từng vẽ cái hàng người dài ra đầu ngõ, ngày đầu tiên.</p>
<p>“Lần này không phải cháu.” Cậu nhìn sang bên cạnh. “Người này đã thấy hết rồi. Thấy cái hàng dài ra, thấy bếp tắt mà vẫn hút khách, thấy khay thịt trống lúc tám giờ. Thấy tiền bị trừ hai lần, thấy hai cuốn sổ gốc.”</p>
<p>Bác Đạt đẩy sang một bát phở nóng. “Ăn đi đã. Nghĩ lúc đói toàn nghĩ bậy.”</p>
<p>“Không cần làm to,” cô Mây dặn. “Cần làm vừa. Cái gì không cần thì đừng mua.”</p>
<p>Mọi người im lặng chờ. Cây bút đang ở phía bạn.</p>`,
  design: [
    {t: 'Hỏi lại cho rõ', ask: 'Bạn được hỏi cô Mây năm câu trước khi vẽ. Bạn hỏi gì?',
      hints: ['Điều gì tệ hơn: bán quá mười nghìn suất, hay vài suất không bán được?', 'Bấm được rồi thì có bao lâu để trả tiền? Một người mua tối đa mấy suất?', 'Công bằng nghĩa là gì: ai bấm trước được trước, hay bốc thăm trong số người đã vào?'],
      sample: 'Cô Mây trả lời: tuyệt đối không bán quá số suất. Mỗi tài khoản tối đa 2 suất. Giữ chỗ 10 phút để trả tiền, quá hạn thì trả lại kho. Người dùng chấp nhận xếp hàng ảo, miễn là thấy vị trí của mình. Màn hình hết hàng được phép trễ vài giây.'},
    {t: 'Ước lượng', ask: 'Lúc 20:00 hệ thống nhận bao nhiêu request mỗi giây? Dữ liệu nặng bao nhiêu?',
      hints: ['Giả sử 200.000 người, mỗi người 5 request, dồn trong 60 giây đầu.', 'Bao nhiêu trong số đó chỉ là đọc? Bao nhiêu thật sự cần ghi vào database?', 'Một đơn khoảng 1 KB. Nhân với số đơn thành công tối đa.'],
      sample: '200.000 × 5 / 60 ≈ 16.700 rps, gần như toàn bộ là đọc trang và hỏi trạng thái. Lượt bấm đặt nếu dồn trong một phút là khoảng 3.300 mỗi giây, nhưng chỉ tối đa 10.000 lượt thành công. Dữ liệu 10.000 × 1 KB = 10 MB. Kết luận: khó ở tranh chấp và đỉnh tải, không khó ở dung lượng. Chưa cần sharding.'},
    {t: 'API và dữ liệu', ask: 'Viết ra các endpoint, các bảng, và các trạng thái của một suất đặt.',
      hints: ['Endpoint nào cần idempotency key?', 'Vẽ sơ đồ trạng thái: giữ chỗ, đã trả tiền, hết hạn, hoàn tiền. Mũi tên nào bị cấm?', 'Số suất còn lại nên là một con số lưu sẵn, hay đếm từ bảng đặt chỗ mỗi lần?'],
      sample: 'POST /reservations kèm Idempotency-Key, GET /reservations/{id}, POST /reservations/{id}/pay. Bảng Stock(EventId, Remaining), Quota(EventId, UserId, Held) và Reservation(Id, UserId, IdemKey, Status, ExpiresAt). Trạng thái: HELD → PAID hoặc HELD → EXPIRED. Mỗi lần chuyển đều kèm điều kiện WHERE Status = \'HELD\', nên không thể vừa hết hạn vừa thanh toán.'},
    {t: 'Không bán quá', ask: 'Còn đúng một suất, hai người bấm cùng một mili giây. Cơ chế nào đảm bảo chỉ một người được?',
      hints: ['SELECT rồi mới UPDATE thì khe hở nằm ở đâu?', 'Mọi lượt đặt cùng trừ vào một dòng. Dòng đó chịu được bao nhiêu lượt mỗi giây?', 'Nếu nó thành nút cổ chai, có thể chia mười nghìn suất thành nhiều ngăn không? Cái giá là gì?'],
      sample: 'UPDATE Stock SET Remaining = Remaining - 1 WHERE EventId = @id AND Remaining > 0, kiểm tra số dòng bị ảnh hưởng. Database khóa dòng nên hai người phải lần lượt. Dòng này là hot row, nên phía trước cần một hàng đợi thả vào với tốc độ database chịu được. Chia kho thành 10 ngăn sẽ tăng tốc độ, nhưng lúc gần hết phải đi tìm ngăn còn hàng.'},
    {t: 'Chịu đợt sóng 20:00', ask: 'Làm sao 16.700 request mỗi giây không chạm tới database?',
      hints: ['Trang mở bán có gì khác nhau giữa hai người dùng không?', 'Nếu database nhận được 500 lượt đặt mỗi giây, 199.500 người còn lại nên thấy gì?', 'Con bot của chương 17 sẽ làm gì lúc 20:00?'],
      sample: 'Trang mở bán là file tĩnh trên CDN, trạng thái còn hàng cache 2 giây với single-flight. Lượt bấm vào phòng chờ ảo, mỗi người một số thứ tự, thả vào khoảng 500 người mỗi giây. Rate limit theo tài khoản, mỗi tài khoản một chỗ trong hàng. Scale sẵn trước 20:00, vì autoscale phản ứng chậm hơn một đợt sóng 60 giây.'},
    {t: 'Thanh toán', ask: 'Cổng thanh toán là bên ngoài, và có thể treo. Khách trả tiền ở phút 9:59 thì sao?',
      hints: ['Có nên gọi cổng thanh toán trong lúc đang giữ transaction không?', 'Chỗ hết hạn lúc 10:00, tin “đã trả tiền” về lúc 10:03. Ai thắng?', 'Khách bấm trả tiền hai lần thì chuyện gì xảy ra?'],
      sample: 'Giữ chỗ trong một transaction ngắn, gọi cổng thanh toán bên ngoài transaction, kèm timeout, circuit breaker và idempotency key. Kết quả về qua webhook. Nếu tin đã trả tiền đến khi chỗ đã EXPIRED: còn hàng thì cấp lại, hết hàng thì tự động hoàn tiền và báo khách. Job dọn chỗ hết hạn cộng thêm 1 phút ân hạn. Dùng outbox để gửi vé.'},
    {t: 'Khi có thứ hỏng', ask: 'Liệt kê ba thứ dễ hỏng nhất đêm đó. Bạn biết bằng cách nào, và làm gì?',
      hints: ['Database chính chết lúc 20:05 thì mất gì? Bạn chấp nhận async replication ở đây không?', 'SLO nào quan trọng nhất đêm nay? Cái gì đáng để đánh thức cả đội?', 'Tính năng nào tắt đi được để cứu luồng đặt chỗ?'],
      sample: 'Database: sync replica với failover tự động, vì mất lượt giữ chỗ nghĩa là bán trùng. Cổng thanh toán: breaker mở thì gia hạn giữ chỗ và báo rõ cho khách. Phòng chờ: nếu Redis chết thì dừng thả người, không mở toang cửa. Theo dõi tỉ lệ đặt chỗ thành công, tuổi của người chờ lâu nhất, và so số suất HELD + PAID + còn lại với 10.000 mỗi phút. Load test ở mức gấp đôi ước lượng trước một tuần.'}
  ],
  simTitle: 'Cho thiết kế của bạn chạy qua sáu sự cố',
  map: [['Hai trăm nghìn người canh giờ','Thundering herd'],['Phòng chờ có số thứ tự','Virtual waiting room'],['Giữ chỗ mười phút','Reservation có hạn (TTL)'],['Hai người, một suất cuối','Race condition'],['Đếm lại mỗi phút cho khớp','Reconciliation'],['Cái gì không cần thì đừng mua','Tránh over-engineering']],
  points: ['<b>Đi đúng thứ tự:</b> làm rõ yêu cầu, ước lượng, API và dữ liệu, sơ đồ tổng, đào sâu một hai chỗ khó, rồi nói về hỏng hóc. Đừng vẽ hộp ở phút đầu tiên.','<b>Con số quyết định thiết kế.</b> 10 MB dữ liệu thì không shard. 16.700 rps đọc thì phải cache. Không có con số thì mọi lựa chọn đều là sở thích.','<b>Nói ra trade-off trước khi bị hỏi:</b> “tôi chọn X, vì Y, cái giá là Z, và sẽ đổi ý nếu W”.','<b>Mỗi thành phần là một thứ phải trực đêm.</b> Nếu không chỉ ra được sự cố nào nó ngăn, hãy bỏ nó đi.','<b>Bất biến cần tự kiểm được.</b> HELD + PAID + còn lại phải luôn bằng 10.000. Viết sẵn câu query đó từ đầu.'],
  file: 'ReservationService.cs (Dapper + SQL Server)',
  code: `public class ReservationService(string cs)
{
    public async Task<ReserveResult> ReserveAsync(int eventId, int userId, string key, CancellationToken ct)
    {
        await using var db = new SqlConnection(cs);
        await db.OpenAsync(ct);
        await using var tx = (SqlTransaction)await db.BeginTransactionAsync(ct);
        try
        {
            // UNIQUE (EventId, UserId, IdemKey): gửi lại thì rơi vào catch
            var id = await db.QuerySingleAsync<long>("""
                INSERT dbo.Reservation (EventId, UserId, IdemKey, Status, ExpiresAt)
                OUTPUT inserted.Id
                VALUES (@eventId, @userId, @key, 'HELD', DATEADD(MINUTE, 10, SYSUTCDATETIME()))
                """, new { eventId, userId, key }, tx);

            // Tối đa 2 suất mỗi tài khoản. Dòng quota được tạo sẵn khi người dùng vào phòng chờ
            var allowed = await db.ExecuteAsync("""
                UPDATE dbo.Quota SET Held = Held + 1
                WHERE  EventId = @eventId AND UserId = @userId AND Held < 2
                """, new { eventId, userId }, tx);
            if (allowed == 0) { await tx.RollbackAsync(ct); return new(null, "LIMIT"); }

            // Trừ kho sau cùng để giữ khóa trên hot row ngắn nhất
            var taken = await db.ExecuteAsync("""
                UPDATE dbo.Stock SET Remaining = Remaining - 1
                WHERE  EventId = @eventId AND Remaining > 0
                """, new { eventId }, tx);

            if (taken == 0) { await tx.RollbackAsync(ct); return new(null, "SOLD_OUT"); }
            await tx.CommitAsync(ct);
            return new(id);
        }
        catch (SqlException ex) when (ex.Number is 2601 or 2627)
        {
            await tx.RollbackAsync(ct);
            var id = await db.QuerySingleAsync<long>("""
                SELECT Id FROM dbo.Reservation
                WHERE  EventId = @eventId AND UserId = @userId AND IdemKey = @key
                """, new { eventId, userId, key });
            return new(id);
        }
    }

    /// <summary>Chạy mỗi 30 giây: trả lại kho và quota các chỗ quá hạn, kèm 1 phút ân hạn.</summary>
    public async Task ExpireAsync()
    {
        await using var db = new SqlConnection(cs);
        await db.ExecuteAsync("""
            SET XACT_ABORT ON;
            BEGIN TRAN;
            DECLARE @gone TABLE (EventId INT, UserId INT);

            UPDATE dbo.Reservation SET Status = 'EXPIRED'
            OUTPUT inserted.EventId, inserted.UserId INTO @gone
            WHERE  Status = 'HELD' AND ExpiresAt < DATEADD(MINUTE, -1, SYSUTCDATETIME());

            UPDATE q SET q.Held = q.Held - g.N
            FROM   dbo.Quota q
            JOIN   (SELECT EventId, UserId, COUNT(*) AS N FROM @gone GROUP BY EventId, UserId) g
                   ON g.EventId = q.EventId AND g.UserId = q.UserId;

            UPDATE s SET s.Remaining = s.Remaining + g.N
            FROM   dbo.Stock s
            JOIN   (SELECT EventId, COUNT(*) AS N FROM @gone GROUP BY EventId) g ON g.EventId = s.EventId;
            COMMIT;
            """);
    }
}

public record ReserveResult(long? ReservationId, string? Error = null);`
});
